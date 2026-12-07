#include "MprisPublisher.h"
#include <QDBusConnection>
#include <QDir>
#include <QFileInfo>
#include <QStandardPaths>

MprisPublisher::MprisPublisher(QObject *parent) : QObject(parent)
{
    new MprisRootAdaptor(this);
    new MprisPlayerAdaptor(this);
    auto bus = QDBusConnection::sessionBus();
    bus.registerService("org.mpris.MediaPlayer2.novaplayer");
    bus.registerObject("/org/mpris/MediaPlayer2", this);
    scanMediaFolders();
}

void MprisPublisher::setTitle(const QString &t)
{
    if (t == m_title) return;
    m_title = t;
    emit stateChanged();
}

void MprisPublisher::setPlaying(bool p)
{
    if (p == m_playing) return;
    m_playing = p;
    emit stateChanged();
}

void MprisPublisher::scanMediaFolders()
{
    QStringList out;
    const QStringList exts{"*.mp3", "*.flac", "*.ogg", "*.wav", "*.m4a", "*.mp4", "*.mkv", "*.webm"};
    for (auto loc : {QStandardPaths::MusicLocation, QStandardPaths::MoviesLocation}) {
        QDir d(QStandardPaths::writableLocation(loc));
        for (const QString &f : d.entryList(exts, QDir::Files, QDir::Name))
            out << d.absoluteFilePath(f);
    }
    m_playlist = out;
    emit playlistChanged();
}

void MprisPublisher::addFile(const QString &path)
{
    const QFileInfo fi(path);
    if (!fi.exists()) return;
    const QString abs = fi.absoluteFilePath();
    if (!m_playlist.contains(abs)) {
        m_playlist.prepend(abs);
        emit playlistChanged();
    }
}
