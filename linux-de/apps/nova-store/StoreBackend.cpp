#include "StoreBackend.h"
#include "NovaTheme.h"
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QStandardPaths>

StoreBackend::StoreBackend(QObject *parent) : QObject(parent)
{
    reloadFeatured();
}

bool StoreBackend::isInstalled(const QString &binaryOrPkg) const
{
    for (const QString &cand : binaryOrPkg.split('|')) {
        if (!QStandardPaths::findExecutable(cand.trimmed()).isEmpty()) return true;
    }
    return false;
}

void StoreBackend::reloadFeatured()
{
    QFile f(NovaTheme::dataDir() + "/apps-catalog.json");
    if (!f.open(QIODevice::ReadOnly)) return;
    QVariantList list = QJsonDocument::fromJson(f.readAll()).object()["apps"].toArray().toVariantList();
    for (QVariant &v : list) {
        QVariantMap m = v.toMap();
        m["installed"] = isInstalled(m["checkBin"].toString());
        v = m;
    }
    m_featured = list;
    emit featuredChanged();
}

void StoreBackend::searchPacman(const QString &query)
{
    if (query.trimmed().isEmpty() || QStandardPaths::findExecutable("pacman").isEmpty()) return;
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, this, [this, p] {
        const QStringList lines = QString::fromUtf8(p->readAllStandardOutput()).split('\n');
        QVariantList out;
        for (int i = 0; i + 1 < lines.size() && out.size() < 40; i += 2) {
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
                {"source", "pacman"},
                {"installed", inst}
            });
        }
        m_results = out;
        emit searchResultsChanged();
        p->deleteLater();
    });
    p->start("pacman", {"-Ss", query.trimmed()});
}

void StoreBackend::searchFlatpak(const QString &query)
{
    if (query.trimmed().isEmpty() || QStandardPaths::findExecutable("flatpak").isEmpty()) {
        m_results = {};
        emit searchResultsChanged();
        return;
    }
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, this, [this, p] {
        QVariantList out;
        for (const QString &line : QString::fromUtf8(p->readAllStandardOutput()).split('\n', Qt::SkipEmptyParts)) {
            const QStringList cols = line.split('\t');
            if (cols.size() >= 3) {
                out.append(QVariantMap{
                    {"name", cols[0]}, {"description", cols[1]}, {"package", cols[2]},
                    {"repo", "flathub"}, {"source", "flatpak"}, {"installed", false}
                });
            }
        }
        m_results = out;
        emit searchResultsChanged();
        p->deleteLater();
    });
    p->start("flatpak", {"search", "--columns=name,description,application", query.trimmed()});
}

void StoreBackend::installPackage(const QString &pkg, const QString &source)
{
    if (source == "flatpak") {
        runPrivileged("flatpak install -y " + pkg);
    } else if (source == "aur") {
        if (!QStandardPaths::findExecutable("yay").isEmpty())
            runPrivileged("yay -S --noconfirm " + pkg);
        else if (!QStandardPaths::findExecutable("paru").isEmpty())
            runPrivileged("paru -S --noconfirm " + pkg);
        else
            m_log = "AUR helper (yay/paru) not detected; run scripts/install-nova-de.sh --with-helium\n", emit logChanged();
    } else {
        runPrivileged("pkexec pacman -S --needed --noconfirm " + pkg);
    }
}

void StoreBackend::removePackage(const QString &pkg, const QString &source)
{
    if (source == "flatpak") runPrivileged("flatpak uninstall -y " + pkg);
    else runPrivileged("pkexec pacman -Rns --noconfirm " + pkg);
}

void StoreBackend::runPrivileged(const QString &shellCmd)
{
    if (m_busy) return;
    m_busy = true;
    m_log = "$ " + shellCmd + "\n";
    emit busyChanged();
    emit logChanged();

    auto *p = new QProcess(this);
    p->setProcessChannelMode(QProcess::MergedChannels);
    connect(p, &QProcess::readyReadStandardOutput, this, [this, p] {
        m_log += QString::fromUtf8(p->readAllStandardOutput());
        emit logChanged();
    });
    connect(p, &QProcess::finished, this, [this, p] {
        m_busy = false;
        emit busyChanged();
        reloadFeatured();
        p->deleteLater();
    });
    p->start("sh", {"-c", shellCmd});
}
