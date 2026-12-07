#pragma once
#include <QObject>
#include <QProcess>
#include <QQmlEngine>
#include <QSet>
#include <QTimer>
#include <QVector>
#include <functional>

/**
 * SystemBridge: real Linux telemetry & controls. CPU/RAM/battery are read straight from
 * /proc and /sys (no process spawn); volume/brightness/Wi-Fi/Bluetooth use wpctl, brightnessctl,
 * nmcli and bluetoothctl asynchronously.
 */
class SystemBridge : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    QML_SINGLETON
    Q_PROPERTY(double cpuPercent READ cpuPercent NOTIFY telemetryChanged)
    Q_PROPERTY(int memUsedMb READ memUsedMb NOTIFY telemetryChanged)
    Q_PROPERTY(int memTotalMb READ memTotalMb NOTIFY telemetryChanged)
    Q_PROPERTY(int batteryPercent READ batteryPercent NOTIFY telemetryChanged)
    Q_PROPERTY(bool charging READ charging NOTIFY telemetryChanged)
    Q_PROPERTY(int volume READ volume NOTIFY audioChanged)
    Q_PROPERTY(bool muted READ muted NOTIFY audioChanged)
    Q_PROPERTY(int brightness READ brightness NOTIFY displayChanged)
    Q_PROPERTY(bool wifiEnabled READ wifiEnabled NOTIFY networkChanged)
    Q_PROPERTY(QString wifiSsid READ wifiSsid NOTIFY networkChanged)
    Q_PROPERTY(bool bluetoothEnabled READ bluetoothEnabled NOTIFY networkChanged)
    Q_PROPERTY(bool caffeine READ caffeine WRITE setCaffeine NOTIFY caffeineChanged)
    Q_PROPERTY(QStringList runningApps READ runningApps NOTIFY runningAppsChanged)
    Q_PROPERTY(QString hostName READ hostName CONSTANT)
    Q_PROPERTY(QString kernel READ kernel CONSTANT)
    Q_PROPERTY(QString gpuName READ gpuName CONSTANT)
    Q_PROPERTY(bool softwareRenderer READ softwareRenderer CONSTANT)

public:
    explicit SystemBridge(QObject *parent = nullptr);

    double cpuPercent() const { return m_cpu; }
    int memUsedMb() const { return m_memUsedMb; }
    int memTotalMb() const { return m_memTotalMb; }
    int batteryPercent() const { return m_battery; }
    bool charging() const { return m_charging; }
    int volume() const { return m_volume; }
    bool muted() const { return m_muted; }
    int brightness() const { return m_brightness; }
    bool wifiEnabled() const { return m_wifi; }
    QString wifiSsid() const { return m_ssid; }
    bool bluetoothEnabled() const { return m_bt; }
    bool caffeine() const { return m_caffeine != nullptr; }
    QStringList runningApps() const { return m_running.values(); }
    QString hostName() const;
    QString kernel() const;
    QString gpuName() const { return m_gpu; }
    bool softwareRenderer() const { return m_softGpu; }

    Q_INVOKABLE void setVolume(int percent);
    Q_INVOKABLE void toggleMute();
    Q_INVOKABLE void setBrightness(int percent);
    Q_INVOKABLE void setWifiEnabled(bool on);
    Q_INVOKABLE void setBluetoothEnabled(bool on);
    void setCaffeine(bool on);
    Q_INVOKABLE void powerAction(const QString &action);
    Q_INVOKABLE bool launchDetached(const QString &program, const QStringList &args = {});
    Q_INVOKABLE void playSound(const QString &name);
    Q_INVOKABLE void refresh();
    Q_INVOKABLE bool isRunning(const QString &execName) const;
    Q_INVOKABLE QString which(const QString &program) const;

    // Pure parsers (unit-tested)
    static QVector<qulonglong> parseCpuStat(const QByteArray &procStat);
    static double cpuPercentBetween(const QVector<qulonglong> &a, const QVector<qulonglong> &b);
    static QPair<qulonglong, qulonglong> parseMeminfo(const QByteArray &meminfo); // total, available (kB)
    static void parseWpctlVolume(const QString &out, int *percent, bool *muted);

signals:
    void telemetryChanged();
    void audioChanged();
    void displayChanged();
    void networkChanged();
    void caffeineChanged();
    void runningAppsChanged();

private:
    void tick();
    void scanRunning();
    void runAsync(const QString &prog, const QStringList &args, std::function<void(const QString &)> cb);

    QTimer m_timer;
    QVector<qulonglong> m_prevCpu;
    double m_cpu = 0;
    int m_memUsedMb = 0, m_memTotalMb = 0, m_battery = -1, m_volume = 50, m_brightness = 100;
    bool m_charging = false, m_muted = false, m_wifi = true, m_bt = false, m_softGpu = false;
    QString m_ssid, m_gpu;
    QProcess *m_caffeine = nullptr;
    QSet<QString> m_running;
    int m_tickCount = 0;
};
