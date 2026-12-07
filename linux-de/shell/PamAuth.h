#pragma once
#include <QObject>
#include <QQmlEngine>

/// Lock-screen password verification through PAM (service "nova-lock").
/// NOTE: the lock is a soft overlay-layer lock (not ext-session-lock-v1), see docs/KNOWN-LIMITATIONS.md.
class PamAuth : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    QML_SINGLETON
    Q_PROPERTY(bool available READ available CONSTANT)
    Q_PROPERTY(bool busy READ busy NOTIFY busyChanged)
    Q_PROPERTY(QString userName READ userName CONSTANT)
public:
    explicit PamAuth(QObject *parent = nullptr) : QObject(parent) {}
    bool available() const;
    bool busy() const { return m_busy; }
    QString userName() const;
    Q_INVOKABLE void authenticate(const QString &password);

signals:
    void result(bool ok);
    void busyChanged();

private:
    bool m_busy = false;
};
