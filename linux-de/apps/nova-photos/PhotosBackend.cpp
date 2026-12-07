#include "PhotosBackend.h"
#include "NovaTheme.h"
#include <QDir>
#include <QFileInfo>
#include <QStandardPaths>

PhotosBackend::PhotosBackend(QObject *parent) : QObject(parent)
{
    const QString pics = QStandardPaths::writableLocation(QStandardPaths::PicturesLocation);
    loadDirectory(QDir(pics).exists() ? pics : NovaTheme::dataDir() + "/wallpapers");
    if (m_images.isEmpty())
        loadDirectory(NovaTheme::dataDir() + "/wallpapers");
}

void PhotosBackend::loadDirectory(const QString &dirPath)
{
    QDir d(dirPath);
    QStringList out;
    for (const QString &f : d.entryList({"*.png", "*.jpg", "*.jpeg", "*.webp", "*.svg", "*.gif"}, QDir::Files, QDir::Name))
        out << d.absoluteFilePath(f);
    m_images = out;
    emit imagesChanged();
}

int PhotosBackend::indexOfFile(const QString &filePath)
{
    const QFileInfo fi(filePath);
    if (!fi.exists()) return -1;
    loadDirectory(fi.dir().absolutePath());
    return m_images.indexOf(fi.absoluteFilePath());
}
