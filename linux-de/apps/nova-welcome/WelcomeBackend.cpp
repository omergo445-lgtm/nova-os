#include "WelcomeBackend.h"
#include "NovaTheme.h"
#include <QCoreApplication>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>
#include <QStandardPaths>

static QString stateFilePath()
{
    return NovaTheme::configDir() + "/state.json";
}

bool WelcomeBackend::needsRun()
{
    QFile f(stateFilePath());
    if (!f.open(QIODevice::ReadOnly)) return true;
    const QJsonObject o = QJsonDocument::fromJson(f.readAll()).object();
    return o["version"].toString() != QLatin1String(NOVA_DE_VERSION);
}

bool WelcomeBackend::isBinaryInstalled(const QString &checkSpec)
{
    for (const QString &cand : checkSpec.split('|', Qt::SkipEmptyParts)) {
        if (!QStandardPaths::findExecutable(cand.trimmed()).isEmpty())
            return true;
    }
    return false;
}

bool WelcomeBackend::isPacmanInstalled(const QString &pkg)
{
    if (QStandardPaths::findExecutable("pacman").isEmpty()) return false;
    QProcess p;
    p.start("pacman", {"-Qq", pkg});
    if (!p.waitForFinished(1500)) return false;
    return p.exitStatus() == QProcess::NormalExit && p.exitCode() == 0;
}

WelcomeBackend::WelcomeBackend(QObject *parent) : QObject(parent)
{
    QFile sf(stateFilePath());
    if (sf.open(QIODevice::ReadOnly))
        m_prevVersion = QJsonDocument::fromJson(sf.readAll()).object()["version"].toString();

    refreshCatalog();
}

void WelcomeBackend::refreshCatalog()
{
    QFile cf(NovaTheme::dataDir() + "/apps-catalog.json");
    if (!cf.open(QIODevice::ReadOnly)) return;

    QVariantList list = QJsonDocument::fromJson(cf.readAll()).object()["apps"].toArray().toVariantList();
    for (QVariant &v : list) {
        QVariantMap m = v.toMap();
        m["installed"] = isBinaryInstalled(m["checkBin"].toString());
        v = m;
    }
    m_catalog = list;
    emit catalogChanged();
}

bool WelcomeBackend::openStore(const QString &tab, const QString &query)
{
    const QString appDir = QCoreApplication::applicationDirPath();
    QString exe;
    const QStringList candidates = {
        appDir + "/nova-store",
        appDir + "/../nova-store/nova-store",
        QStandardPaths::findExecutable("nova-store")
    };
    for (const QString &cand : candidates) {
        if (!cand.isEmpty() && QFileInfo::exists(cand) && QFileInfo(cand).isExecutable()) {
            exe = cand;
            break;
        }
    }
    if (exe.isEmpty()) {
        m_log = "Could not locate nova-store binary.\n";
        emit logChanged();
        return false;
    }

    QStringList args;
    if (!tab.trimmed().isEmpty())
        args << "--tab" << tab.trimmed();
    if (!query.trimmed().isEmpty())
        args << "--search" << query.trimmed();

    return QProcess::startDetached(exe, args);
}

void WelcomeBackend::searchArchPackages(const QString &query)
{
    const QString q = query.trimmed();
    if (q.isEmpty() || QStandardPaths::findExecutable("pacman").isEmpty()) {
        m_storeResults.clear();
        emit storeResultsChanged();
        return;
    }
    m_searching = true;
    emit searchingChanged();

    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, this, [this, p] {
        const QStringList lines = QString::fromUtf8(p->readAllStandardOutput()).split('\n');
        QVariantList out;
        for (int i = 0; i + 1 < lines.size() && out.size() < 35; i += 2) {
            const QString hdr = lines[i].trimmed();
            if (hdr.isEmpty() || !hdr.contains('/')) continue;
            const QString repoPkg = hdr.section(' ', 0, 0);
            const QString name = repoPkg.section('/', 1);
            const bool inst = hdr.contains("[installed");
            out.append(QVariantMap{
                {"name", name},
                {"repo", repoPkg.section('/', 0, 0)},
                {"description", lines[i + 1].trimmed()},
                {"package", name},
                {"installed", inst}
            });
        }
        m_storeResults = out;
        m_searching = false;
        emit storeResultsChanged();
        emit searchingChanged();
        p->deleteLater();
    });
    p->start("pacman", {"-Ss", q});
}

void WelcomeBackend::applyPresets()
{
    const QString cfg = QStandardPaths::writableLocation(QStandardPaths::ConfigLocation);
    const QString presetDir = NovaTheme::dataDir() + "/presets";
    if (QFile::exists(presetDir + "/ghostty-config") && !QFile::exists(cfg + "/ghostty/config")) {
        QDir().mkpath(cfg + "/ghostty");
        QFile::copy(presetDir + "/ghostty-config", cfg + "/ghostty/config");
    }
    if (QFile::exists(presetDir + "/nova.fish") && !QFile::exists(cfg + "/fish/conf.d/nova.fish")) {
        QDir().mkpath(cfg + "/fish/conf.d");
        QFile::copy(presetDir + "/nova.fish", cfg + "/fish/conf.d/nova.fish");
    }
}

void WelcomeBackend::installSelected(const QStringList &appIds, const QStringList &extraPacmanPkgs)
{
    if (m_installing) return;

    static const QRegularExpression safePkgRe(QStringLiteral("^[a-zA-Z0-9@._+-]+$"));
    QStringList requestedPacman;
    bool wantHelium = false;

    for (const QVariant &v : std::as_const(m_catalog)) {
        const QVariantMap m = v.toMap();
        if (!appIds.contains(m["id"].toString())) continue;
        if (m["source"].toString() == "pacman")
            requestedPacman << m["package"].toString().split(' ', Qt::SkipEmptyParts);
        else if (m["id"].toString() == "helium")
            wantHelium = true;
    }

    requestedPacman << extraPacmanPkgs;
    requestedPacman.removeDuplicates();

    QStringList missingPacman;
    for (const QString &pkg : std::as_const(requestedPacman)) {
        if (!safePkgRe.match(pkg).hasMatch()) continue;
        if (!isPacmanInstalled(pkg))
            missingPacman << pkg;
    }

    const bool missingHelium = wantHelium && !isBinaryInstalled(QStringLiteral("helium-browser|helium"));

    applyPresets();
    if (missingPacman.isEmpty() && !missingHelium) {
        markCompleted();
        emit installFinished(true);
        return;
    }

    QString script = "set -e\n";
    if (!missingPacman.isEmpty())
        script += "pacman -S --needed --noconfirm " + missingPacman.join(' ') + "\n";
    if (missingHelium) {
        script += "if ! command -v helium-browser >/dev/null 2>&1 && ! command -v helium >/dev/null 2>&1; then\n"
                  "  echo 'Note: Install helium-browser-bin via Nova Store (AUR) or yay -S helium-browser-bin'\n"
                  "fi\n";
    }

    m_installing = true;
    m_log.clear();
    emit installingChanged();
    emit logChanged();

    auto *proc = new QProcess(this);
    proc->setProcessChannelMode(QProcess::MergedChannels);
    connect(proc, &QProcess::readyReadStandardOutput, this, [this, proc] {
        m_log += QString::fromUtf8(proc->readAllStandardOutput());
        emit logChanged();
    });
    connect(proc, &QProcess::finished, this, [this, proc](int code) {
        m_installing = false;
        emit installingChanged();
        markCompleted();
        emit installFinished(code == 0);
        proc->deleteLater();
    });
    proc->start("pkexec", {"sh", "-c", script});
}

void WelcomeBackend::markCompleted()
{
    QDir().mkpath(NovaTheme::configDir());
    QFile f(stateFilePath());
    if (f.open(QIODevice::WriteOnly | QIODevice::Truncate)) {
        QJsonObject o{{"version", currentVersion()}, {"completed", true}};
        f.write(QJsonDocument(o).toJson(QJsonDocument::Indented));
    }
}
