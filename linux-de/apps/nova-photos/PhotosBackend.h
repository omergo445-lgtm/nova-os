#pragma once
#include <QObject>
#include <QQmlEngine>
#include <QStringList>

class PhotosBackend : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(QStringList images READ images NOTIFY imagesChanged)
public:
    explicit PhotosBackend(QObject *parent = nullptr);
    QStringList images() const { return m_images; }
    Q_INVOKABLE void loadDirectory(const QString &dirPath);
    Q_INVOKABLE int indexOfFile(const QString &filePath);

signals:
    void imagesChanged();

private:
    QStringList m_images;
};
