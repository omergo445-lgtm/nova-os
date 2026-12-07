#pragma once
#include <QDBusAbstractAdaptor>
#include <QObject>
#include <QQmlEngine>
#include <QVariantList>
#include <QVariantMap>

class NotificationServer;

/// Implements org.freedesktop.Notifications (exported through an adaptor) and feeds the shell UI.
class NotificationServer : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    QML_SINGLETON
    Q_PROPERTY(QVariantList popups READ popups NOTIFY popupsChanged)
    Q_PROPERTY(QVariantList history READ history NOTIFY historyChanged)
    Q_PROPERTY(bool dnd READ dnd WRITE setDnd NOTIFY dndChanged)
public:
    explicit NotificationServer(QObject *parent = nullptr);
    QVariantList popups() const { return m_popups; }
    QVariantList history() const { return m_history; }
    bool dnd() const { return m_dnd; }
    void setDnd(bool v) { if (v != m_dnd) { m_dnd = v; emit dndChanged(); } }

    uint notify(const QString &app, uint replaces, const QString &icon, const QString &summary,
                const QString &body, const QStringList &actions, const QVariantMap &hints, int timeout);
    void closeNotification(uint id, uint reason = 3);

    Q_INVOKABLE void dismiss(uint id) { closeNotification(id, 2); }
    Q_INVOKABLE void clearAll();
    Q_INVOKABLE void invokeAction(uint id, const QString &key);

signals:
    void popupsChanged();
    void historyChanged();
    void dndChanged();
    void notificationClosed(uint id, uint reason);
    void actionInvoked(uint id, const QString &key);
    void arrived(const QString &summary);

private:
    void removePopup(uint id);
    QVariantList m_popups, m_history;
    uint m_nextId = 1;
    bool m_dnd = false;
};

class NotificationAdaptor : public QDBusAbstractAdaptor
{
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.freedesktop.Notifications")
public:
    explicit NotificationAdaptor(NotificationServer *s);
public slots:
    uint Notify(const QString &app_name, uint replaces_id, const QString &app_icon, const QString &summary,
                const QString &body, const QStringList &actions, const QVariantMap &hints, int expire_timeout);
    void CloseNotification(uint id);
    QStringList GetCapabilities();
    QString GetServerInformation(QString &vendor, QString &version, QString &spec_version);
signals:
    void NotificationClosed(uint id, uint reason);
    void ActionInvoked(uint id, const QString &action_key);
private:
    NotificationServer *m_server;
};
