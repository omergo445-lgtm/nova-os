#include "SettingsBackend.h"
#include <QProcess>
#include <QScreen>
#include <QGuiApplication>
#include <QStandardPaths>

SettingsBackend::SettingsBackend(QObject *parent) : QObject(parent)
{
    queryDisplays();
}

void SettingsBackend::scanWifi()
{
    if (QStandardPaths::findExecutable("nmcli").isEmpty()) return;
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, this, [this, p] {
        QVariantList out;
        for (const QString &line : QString::fromUtf8(p->readAllStandardOutput()).split('\n', Qt::SkipEmptyParts)) {
            const QStringList cols = line.split(':');
            if (cols.size() >= 3 && !cols[1].isEmpty())
                out.append(QVariantMap{{"active", cols[0] == "yes"}, {"ssid", cols[1]}, {"signal", cols[2]}});
        }
        m_wifi = out;
        emit wifiChanged();
        p->deleteLater();
    });
    p->start("nmcli", {"-t", "-f", "ACTIVE,SSID,SIGNAL", "dev", "wifi", "list"});
}

void SettingsBackend::connectWifi(const QString &ssid, const QString &password)
{
    if (QStandardPaths::findExecutable("nmcli").isEmpty() || ssid.isEmpty()) return;
    QStringList args{"dev", "wifi", "connect", ssid};
    if (!password.isEmpty()) args << "password" << password;
    QProcess::startDetached("nmcli", args);
}

void SettingsBackend::queryDisplays()
{
    QStringList lines;
    for (QScreen *s : QGuiApplication::screens())
        lines << QString("%1 — %2×%3 @ %4 Hz")
                     .arg(s->name())
                     .arg(s->size().width())
                     .arg(s->size().height())
                     .arg(int(s->refreshRate()));
    m_displays = lines.join("\n");
    emit displayChanged();
}

void SettingsBackend::reloadCompositor()
{
    if (!QStandardPaths::findExecutable("labwc").isEmpty())
        QProcess::startDetached("labwc", {"-r"});
}

QVariantList SettingsBackend::shortcuts() const
{
    return {
        QVariantMap{{"keys", "Super + Space / Alt + Space"}, {"desc", "Toggle Nova Spotlight"}},
        QVariantMap{{"keys", "Super + E"}, {"desc", "Open Nova Files"}},
        QVariantMap{{"keys", "Super + Return"}, {"desc", "Open Ghostty + fish"}},
        QVariantMap{{"keys", "Super + B"}, {"desc", "Open Helium Browser"}},
        QVariantMap{{"keys", "Super + I"}, {"desc", "Open System Settings"}},
        QVariantMap{{"keys", "Print / Super + Shift + S"}, {"desc", "Open Nova Capture"}},
        QVariantMap{{"keys", "Super + Left / Right / Up"}, {"desc", "Snap Left / Right / Maximize"}},
        QVariantMap{{"keys", "Super + 1..4"}, {"desc", "Switch Workspace 1..4"}},
        QVariantMap{{"keys", "Super + L"}, {"desc", "Lock Session"}},
    };
}
