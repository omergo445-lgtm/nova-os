#include "SystemBridge.h"
#include <QDir>
#include <QFile>
#include <QRegularExpression>
#include <QStandardPaths>
#include <QSysInfo>
#include <algorithm>

SystemBridge::SystemBridge(QObject *parent) : QObject(parent)
{
    // GPU name from DRM driver (cheap, no lspci dependency)
    QDir drm("/sys/class/drm");
    for (const QString &card : drm.entryList({"card?"}, QDir::Dirs)) {
        QFile f(drm.filePath(card + "/device/uevent"));
        if (f.open(QIODevice::ReadOnly)) {
            const QString text = QString::fromUtf8(f.readAll());
            const auto m = QRegularExpression("DRIVER=(\\S+)").match(text);
            if (m.hasMatch()) { m_gpu = m.captured(1); break; }
        }
    }
    m_softGpu = m_gpu.isEmpty() || qEnvironmentVariable("LIBGL_ALWAYS_SOFTWARE") == "1";
    if (m_gpu.isEmpty()) m_gpu = QStringLiteral("software (llvmpipe)");

    connect(&m_timer, &QTimer::timeout, this, &SystemBridge::tick);
    m_timer.start(2000);
    QTimer::singleShot(0, this, &SystemBridge::refresh);
}

QString SystemBridge::hostName() const { return QSysInfo::machineHostName(); }
QString SystemBridge::kernel() const { return QSysInfo::kernelVersion(); }

QVector<qulonglong> SystemBridge::parseCpuStat(const QByteArray &procStat)
{
    QVector<qulonglong> v;
    const QList<QByteArray> lines = procStat.split('\n');
    if (lines.isEmpty() || !lines.first().startsWith("cpu ")) return v;
    const QList<QByteArray> parts = lines.first().simplified().split(' ');
    for (int i = 1; i < parts.size(); ++i) v.append(parts[i].toULongLong());
    return v;
}

double SystemBridge::cpuPercentBetween(const QVector<qulonglong> &a, const QVector<qulonglong> &b)
{
    if (a.size() < 5 || b.size() < 5) return 0.0;
    auto total = [](const QVector<qulonglong> &v) {
        qulonglong t = 0;
        for (int i = 0; i < std::min<int>(v.size(), 8); ++i) t += v[i];
        return t;
    };
    const qulonglong idleA = a[3] + a[4], idleB = b[3] + b[4];
    const qulonglong totA = total(a), totB = total(b);
    if (totB <= totA) return 0.0;
    const double dTot = double(totB - totA), dIdle = double(idleB - idleA);
    return std::clamp(100.0 * (1.0 - dIdle / dTot), 0.0, 100.0);
}

QPair<qulonglong, qulonglong> SystemBridge::parseMeminfo(const QByteArray &meminfo)
{
    qulonglong total = 0, avail = 0;
    for (const QByteArray &line : meminfo.split('\n')) {
        if (line.startsWith("MemTotal:")) total = line.simplified().split(' ').value(1).toULongLong();
        else if (line.startsWith("MemAvailable:")) avail = line.simplified().split(' ').value(1).toULongLong();
    }
    return {total, avail};
}

void SystemBridge::parseWpctlVolume(const QString &out, int *percent, bool *muted)
{
    const auto m = QRegularExpression("Volume:\\s*([0-9.]+)").match(out);
    if (m.hasMatch()) *percent = int(m.captured(1).toDouble() * 100.0 + 0.5);
    *muted = out.contains("[MUTED]");
}

void SystemBridge::tick()
{
    // CPU
    QFile stat("/proc/stat");
    if (stat.open(QIODevice::ReadOnly)) {
        const auto cur = parseCpuStat(stat.readAll());
        if (!m_prevCpu.isEmpty()) m_cpu = cpuPercentBetween(m_prevCpu, cur);
        m_prevCpu = cur;
    }
    // Memory
    QFile mem("/proc/meminfo");
    if (mem.open(QIODevice::ReadOnly)) {
        const auto [t, a] = parseMeminfo(mem.readAll());
        m_memTotalMb = int(t / 1024);
        m_memUsedMb = int((t - a) / 1024);
    }
    // Battery
    QDir ps("/sys/class/power_supply");
    int bat = -1; bool chg = false;
    for (const QString &d : ps.entryList({"BAT*"}, QDir::Dirs)) {
        QFile cap(ps.filePath(d + "/capacity")), st(ps.filePath(d + "/status"));
        if (cap.open(QIODevice::ReadOnly)) bat = cap.readAll().trimmed().toInt();
        if (st.open(QIODevice::ReadOnly)) chg = st.readAll().trimmed() == "Charging";
        break;
    }
    m_battery = bat; m_charging = chg;
    emit telemetryChanged();

    scanRunning();
    if (++m_tickCount % 5 == 0) refresh();
}

void SystemBridge::scanRunning()
{
    QSet<QString> now;
    QDir proc("/proc");
    for (const QString &pid : proc.entryList(QDir::Dirs | QDir::NoDotAndDotDot)) {
        bool ok = false; pid.toInt(&ok);
        if (!ok) continue;
        QFile f(proc.filePath(pid + "/comm"));
        if (f.open(QIODevice::ReadOnly)) now.insert(QString::fromUtf8(f.readAll()).trimmed());
    }
    if (now != m_running) { m_running = now; emit runningAppsChanged(); }
}

bool SystemBridge::isRunning(const QString &execName) const
{
    const QString base = execName.section('/', -1).left(15); // /proc/*/comm is truncated to 15 chars
    return m_running.contains(base);
}

void SystemBridge::runAsync(const QString &prog, const QStringList &args, std::function<void(const QString &)> cb)
{
    if (QStandardPaths::findExecutable(prog).isEmpty()) { if (cb) cb(QString()); return; }
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, this, [p, cb] {
        if (cb) cb(QString::fromUtf8(p->readAllStandardOutput()));
        p->deleteLater();
    });
    connect(p, &QProcess::errorOccurred, p, [p](QProcess::ProcessError) { p->deleteLater(); });
    p->start(prog, args);
}

void SystemBridge::refresh()
{
    runAsync("wpctl", {"get-volume", "@DEFAULT_AUDIO_SINK@"}, [this](const QString &o) {
        if (o.isEmpty()) return;
        parseWpctlVolume(o, &m_volume, &m_muted);
        emit audioChanged();
    });
    runAsync("brightnessctl", {"-m"}, [this](const QString &o) {
        const QStringList f = o.trimmed().split(',');
        if (f.size() >= 4) {
            QString pct = f[3];
            pct.remove('%');
            m_brightness = pct.toInt();
            emit displayChanged();
        }
    });
    runAsync("nmcli", {"radio", "wifi"}, [this](const QString &o) {
        m_wifi = o.trimmed() == "enabled"; emit networkChanged();
    });
    runAsync("nmcli", {"-t", "-f", "active,ssid", "dev", "wifi"}, [this](const QString &o) {
        QString ssid;
        for (const QString &l : o.split('\n'))
            if (l.startsWith("yes:")) { ssid = l.mid(4); break; }
        if (ssid != m_ssid) { m_ssid = ssid; emit networkChanged(); }
    });
    runAsync("bluetoothctl", {"show"}, [this](const QString &o) {
        m_bt = o.contains("Powered: yes"); emit networkChanged();
    });
}

void SystemBridge::setVolume(int percent)
{
    percent = std::clamp(percent, 0, 100);
    m_volume = percent; emit audioChanged();
    launchDetached("wpctl", {"set-volume", "@DEFAULT_AUDIO_SINK@", QString::number(percent / 100.0, 'f', 2)});
}
void SystemBridge::toggleMute()
{
    m_muted = !m_muted; emit audioChanged();
    launchDetached("wpctl", {"set-mute", "@DEFAULT_AUDIO_SINK@", "toggle"});
}
void SystemBridge::setBrightness(int percent)
{
    percent = std::clamp(percent, 5, 100);
    m_brightness = percent; emit displayChanged();
    launchDetached("brightnessctl", {"set", QString::number(percent) + "%"});
}
void SystemBridge::setWifiEnabled(bool on)
{
    m_wifi = on; emit networkChanged();
    launchDetached("nmcli", {"radio", "wifi", on ? "on" : "off"});
}
void SystemBridge::setBluetoothEnabled(bool on)
{
    m_bt = on; emit networkChanged();
    launchDetached("bluetoothctl", {"power", on ? "on" : "off"});
}

void SystemBridge::setCaffeine(bool on)
{
    if (on == (m_caffeine != nullptr)) return;
    if (on) {
        m_caffeine = new QProcess(this);
        m_caffeine->start("systemd-inhibit",
                          {"--what=idle:sleep", "--who=NOVA DE", "--why=Caffeine", "sleep", "infinity"});
    } else {
        m_caffeine->terminate();
        m_caffeine->waitForFinished(500);
        m_caffeine->deleteLater();
        m_caffeine = nullptr;
    }
    emit caffeineChanged();
}

void SystemBridge::powerAction(const QString &action)
{
    if (action == "poweroff") launchDetached("systemctl", {"poweroff"});
    else if (action == "reboot") launchDetached("systemctl", {"reboot"});
    else if (action == "suspend") launchDetached("systemctl", {"suspend"});
    else if (action == "logout") launchDetached("labwc", {"--exit"});
}

bool SystemBridge::launchDetached(const QString &program, const QStringList &args)
{
    return QProcess::startDetached(program, args);
}

QString SystemBridge::which(const QString &program) const
{
    return QStandardPaths::findExecutable(program);
}

void SystemBridge::playSound(const QString &name)
{
    const QString file = "/usr/share/sounds/freedesktop/stereo/" + name + ".oga";
    if (!QFile::exists(file)) return;
    if (!which("pw-play").isEmpty()) launchDetached("pw-play", {file});
    else if (!which("paplay").isEmpty()) launchDetached("paplay", {file});
}
