#pragma once
#include <QObject>
#include <QProcess>
#include <QQmlEngine>
#include <QVariantList>

class StoreBackend : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(QVariantList featured READ featured NOTIFY featuredChanged)
    Q_PROPERTY(QVariantList searchResults READ searchResults NOTIFY searchResultsChanged)
    Q_PROPERTY(bool busy READ busy NOTIFY busyChanged)
    Q_PROPERTY(QString logOutput READ logOutput NOTIFY logChanged)
public:
    explicit StoreBackend(QObject *parent = nullptr);

    QVariantList featured() const { return m_featured; }
    QVariantList searchResults() const { return m_results; }
    bool busy() const { return m_busy; }
    QString logOutput() const { return m_log; }

    Q_INVOKABLE void reloadFeatured();
    Q_INVOKABLE void searchPacman(const QString &query);
    Q_INVOKABLE void searchFlatpak(const QString &query);
    Q_INVOKABLE void installPackage(const QString &pkg, const QString &source = "pacman");
    Q_INVOKABLE void removePackage(const QString &pkg, const QString &source = "pacman");
    Q_INVOKABLE bool isInstalled(const QString &binaryOrPkg) const;

signals:
    void featuredChanged();
    void searchResultsChanged();
    void busyChanged();
    void logChanged();

private:
    void runPrivileged(const QString &shellCmd);
    QVariantList m_featured, m_results;
    bool m_busy = false;
    QString m_log;
};
