#pragma once
#include <QObject>
#include <QQmlEngine>
#include <QTimer>

/// Client side of MPRIS2: finds the active media player on the session bus (for the Dynamic Pill).
class MprisBridge : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    QML_SINGLETON
    Q_PROPERTY(bool hasPlayer READ hasPlayer NOTIFY changed)
    Q_PROPERTY(bool playing READ playing NOTIFY changed)
    Q_PROPERTY(QString title READ title NOTIFY changed)
    Q_PROPERTY(QString artist READ artist NOTIFY changed)
    Q_PROPERTY(QString player READ player NOTIFY changed)
public:
    explicit MprisBridge(QObject *parent = nullptr);
    bool hasPlayer() const { return !m_service.isEmpty(); }
    bool playing() const { return m_playing; }
    QString title() const { return m_title; }
    QString artist() const { return m_artist; }
    QString player() const { return m_service.section('.', 3); }

    Q_INVOKABLE void playPause();
    Q_INVOKABLE void next();
    Q_INVOKABLE void previous();

    /// Picks the best player service (prefers one that is currently Playing) — unit-tested.
    static QString pickPlayer(const QStringList &services, const QHash<QString, QString> &status);

signals:
    void changed();

private:
    void poll();
    void call(const QString &method);
    QVariant getProp(const QString &service, const QString &prop) const;

    QTimer m_timer;
    QString m_service, m_title, m_artist;
    bool m_playing = false;
};
