#include "WelcomeBackend.h"
#include "NovaTheme.h"
#include <QDir>
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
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

WelcomeBackend::WelcomeBackend(QObject *parent) : QObject(parent)
{
    QFile sf(stateFilePath());
    if (sf.open(QIODevice::ReadOnly))
        m_prevVersion = QJsonDocument::fromJson(sf.readAll()).object()["version"].toString();

    QFile cf(NovaTheme::dataDir() + "/apps-catalog.json");
    if (cf.open(QIODevice::ReadOnly))
        m_catalog = QJsonDocument::fromJson(cf.readAll()).object()["apps"].toArray().toVariantList();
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

void WelcomeBackend::installSelected(const QStringList &appIds)
{
    if (m_installing) return;
    QStringList pacmanPkgs;
    bool wantHelium = false;
    for (const QVariant &v : std::as_const(m_catalog)) {
        const QVariantMap m = v.toMap();
        if (!appIds.contains(m["id"].toString())) continue;
        if (m["source"].toString() == "pacman")
            pacmanPkgs << m["package"].toString().split(' ', Qt::SkipEmptyParts);
        else if (m["id"].toString() == "helium")
            wantHelium = true;
    }

    applyPresets();
    if (pacmanPkgs.isEmpty() && !wantHelium) {
        markCompleted();
        emit installFinished(true);
        return;
    }

    QString script = "set -e\n";
    if (!pacmanPkgs.isEmpty())
        script += "pacman -S --needed --noconfirm " + pacmanPkgs.join(' ') + "\n";
    if (wantHelium) {
        // Use AUR helper if present on user system, otherwise official Arch/AppImage fallback notice
        script += "if ! command -v helium-browser >/dev/null 2>&1 && ! command -v helium >/dev/null 2>&1; then\n"
                  "  echo 'Note: Install helium-browser-bin via yay/paru or install-nova-de.sh --with-helium'\n"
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
