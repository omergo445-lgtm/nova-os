#include "NotificationServer.h"
#include <QDBusConnection>
#include <QDateTime>
#include <QTimer>

NotificationServer::NotificationServer(QObject *parent) : QObject(parent)
{
    new NotificationAdaptor(this);
    auto bus = QDBusConnection::sessionBus();
    if (!bus.registerService("org.freedesktop.Notifications"))
        qWarning("NOVA: another notification daemon owns org.freedesktop.Notifications");
    bus.registerObject("/org/freedesktop/Notifications", this);
}

uint NotificationServer::notify(const QString &app, uint replaces, const QString &icon, const QString &summary,
                                const QString &body, const QStringList &actions, const QVariantMap &hints, int timeout)
{
    Q_UNUSED(hints)
    const uint id = replaces ? replaces : m_nextId++;
    QVariantList acts;
    for (int i = 0; i + 1 < actions.size(); i += 2)
        acts.append(QVariantMap{{"key", actions[i]}, {"label", actions[i + 1]}});
    const QVariantMap n{{"id", id}, {"app", app}, {"icon", icon}, {"summary", summary}, {"body", body},
                        {"actions", acts}, {"time", QDateTime::currentDateTime().toString("HH:mm")}};

    auto replace = [id](QVariantList &list, const QVariantMap &item, bool front) {
        for (int i = 0; i < list.size(); ++i)
            if (list[i].toMap()["id"].toUInt() == id) { list[i] = item; return; }
        if (front) list.prepend(item); else list.append(item);
    };
    replace(m_history, n, true);
    while (m_history.size() > 50) m_history.removeLast();
    emit historyChanged();

    if (!m_dnd) {
        replace(m_popups, n, false);
        emit popupsChanged();
        emit arrived(summary);
        const int ms = timeout < 0 ? 6000 : timeout;
        if (ms > 0) QTimer::singleShot(ms, this, [this, id] { removePopup(id); });
    }
    return id;
}

void NotificationServer::removePopup(uint id)
{
    for (int i = 0; i < m_popups.size(); ++i)
        if (m_popups[i].toMap()["id"].toUInt() == id) { m_popups.removeAt(i); emit popupsChanged(); return; }
}

void NotificationServer::closeNotification(uint id, uint reason)
{
    removePopup(id);
    for (int i = 0; i < m_history.size(); ++i)
        if (m_history[i].toMap()["id"].toUInt() == id) { m_history.removeAt(i); emit historyChanged(); break; }
    emit notificationClosed(id, reason);
}

void NotificationServer::clearAll()
{
    m_popups.clear(); m_history.clear();
    emit popupsChanged(); emit historyChanged();
}

void NotificationServer::invokeAction(uint id, const QString &key)
{
    emit actionInvoked(id, key);
    closeNotification(id, 2);
}

NotificationAdaptor::NotificationAdaptor(NotificationServer *s) : QDBusAbstractAdaptor(s), m_server(s)
{
    connect(s, &NotificationServer::notificationClosed, this, &NotificationAdaptor::NotificationClosed);
    connect(s, &NotificationServer::actionInvoked, this, &NotificationAdaptor::ActionInvoked);
}

uint NotificationAdaptor::Notify(const QString &app_name, uint replaces_id, const QString &app_icon,
                                 const QString &summary, const QString &body, const QStringList &actions,
                                 const QVariantMap &hints, int expire_timeout)
{
    return m_server->notify(app_name, replaces_id, app_icon, summary, body, actions, hints, expire_timeout);
}
void NotificationAdaptor::CloseNotification(uint id) { m_server->closeNotification(id, 3); }
QStringList NotificationAdaptor::GetCapabilities() { return {"body", "actions", "icon-static"}; }
QString NotificationAdaptor::GetServerInformation(QString &vendor, QString &version, QString &spec_version)
{
    vendor = "NOVA DE"; version = NOVA_DE_VERSION; spec_version = "1.2";
    return "nova-shell";
}
