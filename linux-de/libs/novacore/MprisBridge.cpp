#include "MprisBridge.h"
#include <QDBusConnection>
#include <QDBusConnectionInterface>
#include <QDBusInterface>
#include <QDBusReply>
#include <QDBusVariant>

MprisBridge::MprisBridge(QObject *parent) : QObject(parent)
{
    connect(&m_timer, &QTimer::timeout, this, &MprisBridge::poll);
    m_timer.start(1500);
    QTimer::singleShot(0, this, &MprisBridge::poll);
}

QString MprisBridge::pickPlayer(const QStringList &services, const QHash<QString, QString> &status)
{
    QString fallback;
    for (const QString &s : services) {
        if (!s.startsWith("org.mpris.MediaPlayer2.")) continue;
        if (status.value(s) == "Playing") return s;
        if (fallback.isEmpty() && status.value(s) == "Paused") fallback = s;
    }
    return fallback;
}

QVariant MprisBridge::getProp(const QString &service, const QString &prop) const
{
    QDBusInterface props(service, "/org/mpris/MediaPlayer2", "org.freedesktop.DBus.Properties",
                         QDBusConnection::sessionBus());
    props.setTimeout(250);
    QDBusReply<QDBusVariant> r = props.call("Get", "org.mpris.MediaPlayer2.Player", prop);
    return r.isValid() ? r.value().variant() : QVariant();
}

void MprisBridge::poll()
{
    auto *bus = QDBusConnection::sessionBus().interface();
    if (!bus) return;
    const QStringList names = bus->registeredServiceNames().value();
    QHash<QString, QString> status;
    for (const QString &n : names)
        if (n.startsWith("org.mpris.MediaPlayer2.")) status[n] = getProp(n, "PlaybackStatus").toString();

    const QString svc = pickPlayer(names, status);
    QString title, artist;
    bool playing = false;
    if (!svc.isEmpty()) {
        playing = status[svc] == "Playing";
        const QVariant md = getProp(svc, "Metadata");
        QVariantMap map;
        if (md.canConvert<QDBusArgument>()) {
            const QDBusArgument arg = md.value<QDBusArgument>();
            arg >> map;
        } else {
            map = md.toMap();
        }
        title = map.value("xesam:title").toString();
        const QVariant a = map.value("xesam:artist");
        artist = a.canConvert<QStringList>() ? a.toStringList().join(", ") : a.toString();
    }
    if (svc != m_service || playing != m_playing || title != m_title || artist != m_artist) {
        m_service = svc; m_playing = playing; m_title = title; m_artist = artist;
        emit changed();
    }
}

void MprisBridge::call(const QString &method)
{
    if (m_service.isEmpty()) return;
    QDBusInterface i(m_service, "/org/mpris/MediaPlayer2", "org.mpris.MediaPlayer2.Player", QDBusConnection::sessionBus());
    i.asyncCall(method);
}
void MprisBridge::playPause() { call("PlayPause"); }
void MprisBridge::next() { call("Next"); }
void MprisBridge::previous() { call("Previous"); }
