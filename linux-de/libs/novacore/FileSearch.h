#pragma once
#include <QFutureWatcher>
#include <QObject>
#include <QQmlEngine>
#include <QVariantList>
#include <atomic>
#include <memory>

/// Non-blocking multi-threaded file name search (used by Spotlight and Nova Files).
class FileSearch : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(bool running READ running NOTIFY runningChanged)
public:
    explicit FileSearch(QObject *parent = nullptr);
    ~FileSearch() override;
    bool running() const { return m_running; }

    /// Starts a new search; any previous one is cancelled. Emits resultsReady when done.
    Q_INVOKABLE void search(const QString &root, const QString &query, int maxResults = 40);
    Q_INVOKABLE void cancel();

    /// Synchronous core (unit-tested): returns [{name, path, isDir}]
    static QVariantList searchSync(const QString &root, const QString &query, int maxResults,
                                   const std::atomic<int> *generation = nullptr, int myGeneration = 0);

signals:
    void resultsReady(const QVariantList &results);
    void runningChanged();

private:
    std::atomic<int> m_generation{0};
    bool m_running = false;
    QFutureWatcher<QVariantList> m_watcher;
};
