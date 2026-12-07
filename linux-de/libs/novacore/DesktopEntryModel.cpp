#include "DesktopEntryModel.h"
#include <QDir>
#include <QDirIterator>
#include <QFile>
#include <QProcess>
#include <QSet>
#include <QStandardPaths>
#include <algorithm>

DesktopEntryModel::DesktopEntryModel(QObject *parent) : QAbstractListModel(parent) { reload(); }

QHash<int, QByteArray> DesktopEntryModel::roleNames() const
{
    return {{NameRole, "name"}, {CommentRole, "comment"}, {IconRole, "icon"}, {ExecRole, "exec"}, {IdRole, "desktopId"}};
}

QVariant DesktopEntryModel::data(const QModelIndex &index, int role) const
{
    if (!index.isValid() || index.row() >= m_view.size()) return {};
    const DesktopEntry &e = m_view[index.row()];
    switch (role) {
    case NameRole: return e.name;
    case CommentRole: return e.comment;
    case IconRole: return e.icon;
    case ExecRole: return e.exec;
    case IdRole: return e.id;
    }
    return {};
}

DesktopEntry DesktopEntryModel::parseDesktopFile(const QString &path, const QString &id, bool *ok)
{
    DesktopEntry e;
    e.id = id;
    *ok = false;
    QFile f(path);
    if (!f.open(QIODevice::ReadOnly | QIODevice::Text)) return e;
    bool inEntry = false, isApp = false, hidden = false, onlyShowIn = false;
    while (!f.atEnd()) {
        const QString line = QString::fromUtf8(f.readLine()).trimmed();
        if (line.startsWith('[')) { inEntry = (line == "[Desktop Entry]"); continue; }
        if (!inEntry || line.isEmpty() || line.startsWith('#')) continue;
        const int eq = line.indexOf('=');
        if (eq < 0) continue;
        const QString key = line.left(eq), val = line.mid(eq + 1);
        if (key == "Type") isApp = (val == "Application");
        else if (key == "Name") e.name = val;
        else if (key == "Comment") e.comment = val;
        else if (key == "Icon") e.icon = val;
        else if (key == "Exec") e.exec = val;
        else if (key == "Keywords") e.keywords = val;
        else if (key == "NoDisplay") e.noDisplay = (val == "true");
        else if (key == "Hidden") hidden = (val == "true");
        else if (key == "OnlyShowIn") onlyShowIn = true;
    }
    Q_UNUSED(onlyShowIn)
    *ok = isApp && !hidden && !e.name.isEmpty() && !e.exec.isEmpty();
    return e;
}

QStringList DesktopEntryModel::stripExec(const QString &exec)
{
    QStringList parts = QProcess::splitCommand(exec);
    QStringList out;
    for (QString p : parts) {
        p.replace("%%", "\x01");
        static const QStringList codes = {"%f", "%F", "%u", "%U", "%d", "%D", "%n", "%N", "%i", "%c", "%k", "%v", "%m"};
        if (codes.contains(p)) continue;
        for (const QString &c : codes) p.remove(c);
        p.replace("\x01", "%");
        if (!p.isEmpty()) out << p;
    }
    return out;
}

int DesktopEntryModel::score(const DesktopEntry &e, const QString &query)
{
    const QString q = query.trimmed().toLower();
    if (q.isEmpty()) return 1;
    const QString n = e.name.toLower();
    if (n == q) return 100;
    if (n.startsWith(q)) return 80;
    if (n.contains(q)) return 60;
    if (e.keywords.toLower().contains(q)) return 40;
    if (e.comment.toLower().contains(q)) return 20;
    return 0;
}

void DesktopEntryModel::reload()
{
    QSet<QString> seen;
    QVector<DesktopEntry> all;
    QStringList dirs = QStandardPaths::standardLocations(QStandardPaths::ApplicationsLocation);
    for (const QString &d : std::as_const(dirs)) {
        QDirIterator it(d, {"*.desktop"}, QDir::Files, QDirIterator::Subdirectories);
        while (it.hasNext()) {
            const QString path = it.next();
            QString id = QDir(d).relativeFilePath(path);
            id.replace('/', '-');
            if (seen.contains(id)) continue;
            seen.insert(id);
            bool ok;
            DesktopEntry e = parseDesktopFile(path, id, &ok);
            if (ok && !e.noDisplay) all.append(e);
        }
    }
    std::sort(all.begin(), all.end(), [](const DesktopEntry &a, const DesktopEntry &b) {
        return a.name.compare(b.name, Qt::CaseInsensitive) < 0;
    });
    beginResetModel();
    m_all = all;
    endResetModel();
    applyFilter();
}

void DesktopEntryModel::setFilter(const QString &f)
{
    if (f == m_filter) return;
    m_filter = f;
    applyFilter();
    emit filterChanged();
}

void DesktopEntryModel::applyFilter()
{
    QVector<QPair<int, DesktopEntry>> scored;
    for (const DesktopEntry &e : std::as_const(m_all)) {
        const int s = score(e, m_filter);
        if (s > 0) scored.append({s, e});
    }
    std::stable_sort(scored.begin(), scored.end(), [](const auto &a, const auto &b) { return a.first > b.first; });
    beginResetModel();
    m_view.clear();
    for (const auto &p : std::as_const(scored)) m_view.append(p.second);
    endResetModel();
    emit countChanged();
}

bool DesktopEntryModel::launchExec(const QString &exec)
{
    const QStringList argv = stripExec(exec);
    if (argv.isEmpty()) return false;
    return QProcess::startDetached(argv.first(), argv.mid(1));
}

bool DesktopEntryModel::launch(int row)
{
    if (row < 0 || row >= m_view.size()) return false;
    return launchExec(m_view[row].exec);
}

bool DesktopEntryModel::launchById(const QString &desktopId)
{
    for (const DesktopEntry &e : std::as_const(m_all))
        if (e.id == desktopId) return launchExec(e.exec);
    return false;
}

static QVariantMap toMap(const DesktopEntry &e)
{
    return {{"id", e.id}, {"name", e.name}, {"comment", e.comment}, {"icon", e.icon}, {"exec", e.exec}};
}

QVariantMap DesktopEntryModel::entryById(const QString &candidates) const
{
    for (const QString &c : candidates.split('|')) {
        const QString want = c.trimmed();
        for (const DesktopEntry &e : m_all) {
            if (e.id == want || e.id == want + ".desktop") return toMap(e);
        }
    }
    return {};
}

QVariantList DesktopEntryModel::search(const QString &query, int limit) const
{
    QVector<QPair<int, const DesktopEntry *>> scored;
    for (const DesktopEntry &e : m_all) {
        const int s = score(e, query);
        if (s > 0) scored.append({s, &e});
    }
    std::stable_sort(scored.begin(), scored.end(), [](const auto &a, const auto &b) { return a.first > b.first; });
    QVariantList out;
    for (const auto &p : std::as_const(scored)) {
        out.append(toMap(*p.second));
        if (out.size() >= limit) break;
    }
    return out;
}

QVariantList DesktopEntryModel::allApps() const
{
    QVariantList out;
    for (const DesktopEntry &e : m_all) out.append(toMap(e));
    return out;
}
