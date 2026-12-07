#pragma once
#include <QDBusAbstractAdaptor>
#include <QObject>
#include <QQmlEngine>
#include <QStringList>
#include <QVariantMap>

class MprisPublisher : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(QString title READ title WRITE setTitle NOTIFY stateChanged)
    Q_PROPERTY(bool playing READ playing WRITE setPlaying NOTIFY stateChanged)
    Q_PROPERTY(QStringList playlist READ playlist NOTIFY playlistChanged)
public:
    explicit MprisPublisher(QObject *parent = nullptr);

    QString title() const { return m_title; }
    bool playing() const { return m_playing; }
    QStringList playlist() const { return m_playlist; }

    void setTitle(const QString &t);
    void setPlaying(bool p);
    Q_INVOKABLE void scanMediaFolders();
    Q_INVOKABLE void addFile(const QString &path);

signals:
    void stateChanged();
    void playlistChanged();
    void playPauseRequested();
    void nextRequested();
    void previousRequested();

private:
    QString m_title;
    bool m_playing = false;
    QStringList m_playlist;
};

class MprisRootAdaptor : public QDBusAbstractAdaptor
{
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.mpris.MediaPlayer2")
    Q_PROPERTY(QString Identity READ identity)
    Q_PROPERTY(bool CanQuit READ canQuit)
public:
    explicit MprisRootAdaptor(MprisPublisher *p) : QDBusAbstractAdaptor(p) {}
    QString identity() const { return QStringLiteral("Nova Player"); }
    bool canQuit() const { return true; }
public slots:
    void Raise() {}
    void Quit() {}
};

class MprisPlayerAdaptor : public QDBusAbstractAdaptor
{
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.mpris.MediaPlayer2.Player")
    Q_PROPERTY(QString PlaybackStatus READ playbackStatus)
    Q_PROPERTY(QVariantMap Metadata READ metadata)
    Q_PROPERTY(bool CanPlay READ yes)
    Q_PROPERTY(bool CanPause READ yes)
    Q_PROPERTY(bool CanGoNext READ yes)
    Q_PROPERTY(bool CanGoPrevious READ yes)
public:
    explicit MprisPlayerAdaptor(MprisPublisher *p) : QDBusAbstractAdaptor(p), m_p(p) {}
    QString playbackStatus() const { return m_p->playing() ? "Playing" : "Paused"; }
    QVariantMap metadata() const { return {{"xesam:title", m_p->title()}, {"xesam:artist", QStringList{"Nova Player"}}}; }
    bool yes() const { return true; }
public slots:
    void PlayPause() { emit m_p->playPauseRequested(); }
    void Play() { if (!m_p->playing()) emit m_p->playPauseRequested(); }
    void Pause() { if (m_p->playing()) emit m_p->playPauseRequested(); }
    void Next() { emit m_p->nextRequested(); }
    void Previous() { emit m_p->previousRequested(); }
private:
    MprisPublisher *m_p;
};
