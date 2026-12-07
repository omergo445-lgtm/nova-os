#include "FileSearch.h"
#include <QDirIterator>
#include <QFileInfo>
#include <QtConcurrent>

FileSearch::FileSearch(QObject *parent) : QObject(parent)
{
    connect(&m_watcher, &QFutureWatcher<QVariantList>::finished, this, [this] {
        m_running = false;
        emit runningChanged();
        emit resultsReady(m_watcher.result());
    });
}

FileSearch::~FileSearch()
{
    ++m_generation;
    m_watcher.waitForFinished();
}

void FileSearch::cancel() { ++m_generation; }

void FileSearch::search(const QString &root, const QString &query, int maxResults)
{
    const int gen = ++m_generation;
    if (query.trimmed().isEmpty()) {
        emit resultsReady({});
        return;
    }
    m_running = true;
    emit runningChanged();
    m_watcher.setFuture(QtConcurrent::run([=, this] {
        return searchSync(root, query, maxResults, &m_generation, gen);
    }));
}

QVariantList FileSearch::searchSync(const QString &root, const QString &query, int maxResults,
                                    const std::atomic<int> *generation, int myGeneration)
{
    QVariantList out;
    const QString q = query.trimmed().toLower();
    if (q.isEmpty()) return out;
    const int baseDepth = root.count('/');
    int visited = 0;
    QDirIterator it(root, QDir::AllEntries | QDir::NoDotAndDotDot, QDirIterator::Subdirectories);
    while (it.hasNext()) {
        if (generation && generation->load() != myGeneration) return {};
        if (++visited > 300000) break;
        const QString path = it.next();
        const QFileInfo fi = it.fileInfo();
        const QString name = fi.fileName();
        if (name.startsWith('.')) continue;
        if (fi.isDir() && (name == "node_modules" || path.count('/') - baseDepth > 7 || fi.isSymLink()))
            continue;
        if (name.toLower().contains(q)) {
            out.append(QVariantMap{{"name", name}, {"path", path}, {"isDir", fi.isDir()}});
            if (out.size() >= maxResults) break;
        }
    }
    return out;
}
