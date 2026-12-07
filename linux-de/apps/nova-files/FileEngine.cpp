#include "FileEngine.h"
#include "NovaTheme.h"
#include <QClipboard>
#include <QCryptographicHash>
#include <QDateTime>
#include <QDesktopServices>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QGuiApplication>
#include <QImage>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QMimeData>
#include <QMimeDatabase>
#include <QProcess>
#include <QRegularExpression>
#include <QStandardPaths>
#include <QStorageInfo>
#include <QUrl>
#include <algorithm>

FileEngine::FileEngine(QObject *parent) : QObject(parent)
{
    m_trashRoot = QStandardPaths::writableLocation(QStandardPaths::GenericDataLocation) + "/Trash";
    m_metaFile = NovaTheme::configDir() + "/files-meta.json";
    loadMeta();
}

QString FileEngine::homePath() const
{
    return QStandardPaths::writableLocation(QStandardPaths::HomeLocation);
}

void FileEngine::setTrashRoot(const QString &path)
{
    if (path == m_trashRoot) return;
    m_trashRoot = path;
    emit metaChanged();
}

QString FileEngine::formatSize(qint64 bytes)
{
    if (bytes < 1024) return QString::number(bytes) + " B";
    const char *units[] = {"KB", "MB", "GB", "TB"};
    double v = double(bytes);
    int u = -1;
    while (v >= 1024.0 && u < 3) { v /= 1024.0; ++u; }
    return QString::number(v, 'f', v >= 100 ? 0 : 1) + " " + units[std::max(0, u)];
}

static QString iconForInfo(const QFileInfo &fi, const QMimeDatabase &db)
{
    if (fi.isDir()) {
        const QString n = fi.fileName().toLower();
        if (n == "desktop") return "user-desktop";
        if (n == "documents") return "folder-documents";
        if (n == "downloads") return "folder-download";
        if (n == "pictures") return "folder-pictures";
        if (n == "music") return "folder-music";
        if (n == "videos") return "folder-videos";
        return "folder";
    }
    const QMimeType mt = db.mimeTypeForFile(fi, QMimeDatabase::MatchExtension);
    if (!mt.iconName().isEmpty()) return mt.iconName();
    return "text-x-generic";
}

QVariantList FileEngine::listDir(const QString &path, bool showHidden,
                                 const QString &sortBy, const QString &tagFilter) const
{
    if (path == "trash://") return listTrash();

    QDir dir(path);
    if (!dir.exists()) return {};
    QDir::Filters f = QDir::AllEntries | QDir::NoDotAndDotDot;
    if (showHidden) f |= QDir::Hidden;

    QFileInfoList infos = dir.entryInfoList(f);
    std::sort(infos.begin(), infos.end(), [&](const QFileInfo &a, const QFileInfo &b) {
        if (a.isDir() != b.isDir()) return a.isDir();
        if (sortBy == "size") return a.size() > b.size();
        if (sortBy == "modified") return a.lastModified() > b.lastModified();
        return a.fileName().compare(b.fileName(), Qt::CaseInsensitive) < 0;
    });

    QMimeDatabase db;
    QVariantList out;
    for (const QFileInfo &fi : std::as_const(infos)) {
        const QString abs = fi.absoluteFilePath();
        const QString tag = m_tags.value(abs);
        if (!tagFilter.isEmpty() && tag != tagFilter) continue;
        const QString mime = fi.isDir() ? "inode/directory"
                                        : db.mimeTypeForFile(fi, QMimeDatabase::MatchExtension).name();
        out.append(QVariantMap{
            {"name", fi.fileName()},
            {"path", abs},
            {"isDir", fi.isDir()},
            {"size", fi.isDir() ? 0 : fi.size()},
            {"sizeText", fi.isDir() ? QStringLiteral("Folder") : formatSize(fi.size())},
            {"modified", fi.lastModified().toString("yyyy-MM-dd HH:mm")},
            {"icon", iconForInfo(fi, db)},
            {"mime", mime},
            {"isImage", mime.startsWith("image/")},
            {"isArchive", mime.contains("zip") || mime.contains("tar") || mime.contains("zstd") || mime.contains("7z")},
            {"starred", m_starred.contains(abs)},
            {"tag", tag}
        });
    }
    return out;
}

QVariantList FileEngine::listTrash() const
{
    QDir filesDir(m_trashRoot + "/files");
    QDir infoDir(m_trashRoot + "/info");
    if (!filesDir.exists()) return {};
    QMimeDatabase db;
    QVariantList out;
    for (const QFileInfo &fi : filesDir.entryInfoList(QDir::AllEntries | QDir::NoDotAndDotDot)) {
        QString origPath, delDate;
        QFile inf(infoDir.filePath(fi.fileName() + ".trashinfo"));
        if (inf.open(QIODevice::ReadOnly)) {
            for (const QByteArray &line : inf.readAll().split('\n')) {
                if (line.startsWith("Path=")) origPath = QUrl::fromPercentEncoding(line.mid(5).trimmed());
                else if (line.startsWith("DeletionDate=")) delDate = QString::fromUtf8(line.mid(13).trimmed());
            }
        }
        out.append(QVariantMap{
            {"name", fi.fileName()},
            {"path", fi.absoluteFilePath()},
            {"trashName", fi.fileName()},
            {"originalPath", origPath},
            {"isDir", fi.isDir()},
            {"sizeText", fi.isDir() ? QStringLiteral("Folder") : formatSize(fi.size())},
            {"modified", delDate.isEmpty() ? fi.lastModified().toString("yyyy-MM-dd HH:mm") : delDate},
            {"icon", iconForInfo(fi, db)},
            {"isTrash", true}
        });
    }
    return out;
}

QVariantList FileEngine::quickPlaces() const
{
    const QString h = homePath();
    struct P { const char *name; QString path; const char *icon; };
    const QVector<P> places = {
        {"Home", h, "user-home"},
        {"Desktop", h + "/Desktop", "user-desktop"},
        {"Documents", h + "/Documents", "folder-documents"},
        {"Downloads", h + "/Downloads", "folder-download"},
        {"Pictures", h + "/Pictures", "folder-pictures"},
        {"Music", h + "/Music", "folder-music"},
        {"Videos", h + "/Videos", "folder-videos"},
    };
    QVariantList out;
    for (const P &p : places)
        if (QDir(p.path).exists())
            out.append(QVariantMap{{"name", QString::fromUtf8(p.name)}, {"path", p.path}, {"icon", QString::fromUtf8(p.icon)}});
    return out;
}

QVariantList FileEngine::drives() const
{
    QVariantList out;
    for (const QStorageInfo &s : QStorageInfo::mountedVolumes()) {
        if (!s.isValid() || !s.isReady() || s.bytesTotal() <= 0) continue;
        const QString fs = QString::fromUtf8(s.fileSystemType());
        if (fs == "tmpfs" || fs == "devtmpfs" || fs == "squashfs" || fs == "overlay" && s.rootPath() != "/")
            continue;
        if (s.rootPath().startsWith("/boot") || s.rootPath().startsWith("/run/credentials")) continue;
        const qint64 used = s.bytesTotal() - s.bytesAvailable();
        out.append(QVariantMap{
            {"name", s.displayName().isEmpty() ? s.rootPath() : s.displayName()},
            {"mountPoint", s.rootPath()},
            {"device", QString::fromUtf8(s.device())},
            {"fs", fs},
            {"usedText", formatSize(used) + " / " + formatSize(s.bytesTotal())},
            {"ratio", std::clamp(double(used) / double(s.bytesTotal()), 0.0, 1.0)}
        });
    }
    return out;
}

QVariantList FileEngine::breadcrumbs(const QString &path) const
{
    if (path == "trash://")
        return {QVariantMap{{"name", "Trash"}, {"path", "trash://"}}};
    QVariantList out{QVariantMap{{"name", "/"}, {"path", "/"}}};
    const QStringList parts = QDir::cleanPath(path).split('/', Qt::SkipEmptyParts);
    QString acc;
    for (const QString &p : parts) {
        acc += "/" + p;
        out.append(QVariantMap{{"name", p}, {"path", acc}});
    }
    return out;
}

QString FileEngine::parentPath(const QString &path) const
{
    if (path == "trash://" || path == "/") return "/";
    QDir d(path);
    d.cdUp();
    return d.absolutePath();
}

bool FileEngine::isDirectory(const QString &path) const
{
    return path == "trash://" || QFileInfo(path).isDir();
}

QString FileEngine::uniqueDestPath(const QString &destDir, const QString &baseName)
{
    QDir dir(destDir);
    QString candidate = dir.filePath(baseName);
    if (!QFileInfo::exists(candidate)) return candidate;
    const QFileInfo fi(baseName);
    const QString stem = fi.completeBaseName();
    const QString ext = fi.suffix().isEmpty() ? QString() : ("." + fi.suffix());
    int n = 2;
    while (QFileInfo::exists(candidate)) {
        candidate = dir.filePath(QString("%1 (%2)%3").arg(stem).arg(n++).arg(ext));
    }
    return candidate;
}

bool FileEngine::copyRecursive(const QString &src, const QString &dst)
{
    const QFileInfo fi(src);
    if (fi.isDir()) {
        if (!QDir().mkpath(dst)) return false;
        QDir sd(src);
        for (const QFileInfo &ch : sd.entryInfoList(QDir::AllEntries | QDir::NoDotAndDotDot | QDir::Hidden))
            if (!copyRecursive(ch.absoluteFilePath(), dst + "/" + ch.fileName())) return false;
        return true;
    }
    return QFile::copy(src, dst);
}

void FileEngine::pushUndo(const UndoOp &op)
{
    m_undo.append(op);
    while (m_undo.size() > 30) m_undo.removeFirst();
    m_redo.clear();
    emit undoChanged();
    emit fsChanged();
}

QString FileEngine::createFolder(const QString &dir, const QString &name)
{
    const QString clean = name.trimmed().replace('/', '_');
    if (clean.isEmpty()) return {};
    const QString dst = uniqueDestPath(dir, clean);
    if (!QDir().mkpath(dst)) return {};
    pushUndo({UndoOp::Create, "Create folder " + clean, {{QString(), dst}}});
    return dst;
}

QString FileEngine::createFile(const QString &dir, const QString &name, const QString &content)
{
    const QString clean = name.trimmed().replace('/', '_');
    if (clean.isEmpty()) return {};
    const QString dst = uniqueDestPath(dir, clean);
    QFile f(dst);
    if (!f.open(QIODevice::WriteOnly)) return {};
    f.write(content.toUtf8());
    f.close();
    pushUndo({UndoOp::Create, "Create file " + clean, {{QString(), dst}}});
    return dst;
}

QString FileEngine::renameItem(const QString &path, const QString &newName)
{
    const QString clean = newName.trimmed().replace('/', '_');
    if (clean.isEmpty()) return {};
    const QFileInfo fi(path);
    const QString dst = fi.dir().filePath(clean);
    if (dst == path || QFileInfo::exists(dst)) return {};
    if (!QFile::rename(path, dst)) return {};
    pushUndo({UndoOp::Rename, "Rename " + fi.fileName(), {{path, dst}}});
    return dst;
}

QStringList FileEngine::copyItems(const QStringList &paths, const QString &destDir)
{
    QStringList created;
    QVector<QPair<QString, QString>> pairs;
    for (const QString &src : paths) {
        const QFileInfo fi(src);
        if (!fi.exists()) continue;
        const QString dst = uniqueDestPath(destDir, fi.fileName());
        if (copyRecursive(src, dst)) {
            created << dst;
            pairs.append({src, dst});
        }
    }
    if (!pairs.isEmpty())
        pushUndo({UndoOp::Copy, QString("Copy %1 item(s)").arg(pairs.size()), pairs});
    return created;
}

QStringList FileEngine::moveItems(const QStringList &paths, const QString &destDir)
{
    QStringList moved;
    QVector<QPair<QString, QString>> pairs;
    for (const QString &src : paths) {
        const QFileInfo fi(src);
        if (!fi.exists() || fi.dir().absolutePath() == QDir(destDir).absolutePath()) continue;
        const QString dst = uniqueDestPath(destDir, fi.fileName());
        bool ok = QFile::rename(src, dst);
        if (!ok) {
            // Cross-filesystem fallback
            if (copyRecursive(src, dst)) {
                ok = fi.isDir() ? QDir(src).removeRecursively() : QFile::remove(src);
            }
        }
        if (ok) {
            moved << dst;
            pairs.append({src, dst});
        }
    }
    if (!pairs.isEmpty())
        pushUndo({UndoOp::Move, QString("Move %1 item(s)").arg(pairs.size()), pairs});
    return moved;
}

QStringList FileEngine::trashItems(const QStringList &paths)
{
    QDir().mkpath(m_trashRoot + "/files");
    QDir().mkpath(m_trashRoot + "/info");
    QStringList trashed;
    QVector<QPair<QString, QString>> pairs;
    for (const QString &src : paths) {
        const QFileInfo fi(src);
        if (!fi.exists()) continue;
        const QString dst = uniqueDestPath(m_trashRoot + "/files", fi.fileName());
        const QString trashName = QFileInfo(dst).fileName();
        QFile inf(m_trashRoot + "/info/" + trashName + ".trashinfo");
        if (!inf.open(QIODevice::WriteOnly | QIODevice::Truncate)) continue;
        const QByteArray encoded = QUrl::toPercentEncoding(fi.absoluteFilePath(), "/");
        inf.write("[Trash Info]\nPath=" + encoded + "\nDeletionDate=" +
                  QDateTime::currentDateTime().toString(Qt::ISODate).toUtf8() + "\n");
        inf.close();

        bool ok = QFile::rename(src, dst);
        if (!ok && copyRecursive(src, dst))
            ok = fi.isDir() ? QDir(src).removeRecursively() : QFile::remove(src);
        if (ok) {
            trashed << trashName;
            pairs.append({trashName, fi.absoluteFilePath()});
        } else {
            inf.remove();
        }
    }
    if (!pairs.isEmpty())
        pushUndo({UndoOp::Trash, QString("Move %1 item(s) to Trash").arg(pairs.size()), pairs});
    return trashed;
}

bool FileEngine::restoreTrashItem(const QString &trashFileName)
{
    const QString trashFile = m_trashRoot + "/files/" + trashFileName;
    const QString infoFile = m_trashRoot + "/info/" + trashFileName + ".trashinfo";
    QFile inf(infoFile);
    if (!QFileInfo::exists(trashFile) || !inf.open(QIODevice::ReadOnly)) return false;
    QString origPath;
    for (const QByteArray &line : inf.readAll().split('\n'))
        if (line.startsWith("Path=")) origPath = QUrl::fromPercentEncoding(line.mid(5).trimmed());
    inf.close();
    if (origPath.isEmpty()) return false;

    const QFileInfo origFi(origPath);
    QDir().mkpath(origFi.dir().absolutePath());
    const QString finalDst = QFileInfo::exists(origPath)
                                 ? uniqueDestPath(origFi.dir().absolutePath(), origFi.fileName())
                                 : origPath;
    bool ok = QFile::rename(trashFile, finalDst);
    if (!ok && copyRecursive(trashFile, finalDst))
        ok = QFileInfo(trashFile).isDir() ? QDir(trashFile).removeRecursively() : QFile::remove(trashFile);
    if (ok) {
        QFile::remove(infoFile);
        emit fsChanged();
    }
    return ok;
}

void FileEngine::emptyTrash()
{
    QDir(m_trashRoot + "/files").removeRecursively();
    QDir(m_trashRoot + "/info").removeRecursively();
    QDir().mkpath(m_trashRoot + "/files");
    QDir().mkpath(m_trashRoot + "/info");
    emit fsChanged();
}

bool FileEngine::applyInverse(const UndoOp &op, UndoOp *rev)
{
    rev->label = op.label;
    switch (op.kind) {
    case UndoOp::Create: {
        // Inverse of create is moving created item to trash
        QStringList targets;
        for (const auto &p : op.pairs) targets << p.second;
        QDir().mkpath(m_trashRoot + "/files");
        QDir().mkpath(m_trashRoot + "/info");
        rev->kind = UndoOp::Trash;
        for (const QString &t : targets) {
            const QFileInfo fi(t);
            if (!fi.exists()) continue;
            const QString dst = uniqueDestPath(m_trashRoot + "/files", fi.fileName());
            const QString tn = QFileInfo(dst).fileName();
            QFile inf(m_trashRoot + "/info/" + tn + ".trashinfo");
            if (inf.open(QIODevice::WriteOnly)) {
                inf.write("[Trash Info]\nPath=" + QUrl::toPercentEncoding(t, "/") +
                          "\nDeletionDate=" + QDateTime::currentDateTime().toString(Qt::ISODate).toUtf8() + "\n");
                inf.close();
            }
            if (QFile::rename(t, dst)) rev->pairs.append({tn, t});
        }
        return !rev->pairs.isEmpty();
    }
    case UndoOp::Copy: {
        rev->kind = UndoOp::Copy;
        for (const auto &p : op.pairs) {
            const QFileInfo fi(p.second);
            if (fi.isDir()) QDir(p.second).removeRecursively();
            else QFile::remove(p.second);
        }
        rev->pairs = op.pairs;
        return true;
    }
    case UndoOp::Rename:
    case UndoOp::Move: {
        rev->kind = op.kind;
        for (int i = op.pairs.size() - 1; i >= 0; --i) {
            const auto &p = op.pairs[i];
            if (QFile::rename(p.second, p.first))
                rev->pairs.append({p.second, p.first});
        }
        return !rev->pairs.isEmpty();
    }
    case UndoOp::Trash: {
        rev->kind = UndoOp::Create;
        for (const auto &p : op.pairs) {
            if (restoreTrashItem(p.first))
                rev->pairs.append({QString(), p.second});
        }
        return !rev->pairs.isEmpty();
    }
    }
    return false;
}

bool FileEngine::undo()
{
    if (m_undo.isEmpty()) return false;
    const UndoOp op = m_undo.takeLast();
    UndoOp rev;
    const bool ok = applyInverse(op, &rev);
    if (ok) m_redo.append({op.kind, op.label, op.pairs});
    emit undoChanged();
    emit fsChanged();
    return ok;
}

bool FileEngine::redo()
{
    if (m_redo.isEmpty()) return false;
    const UndoOp op = m_redo.takeLast();
    bool ok = false;
    if (op.kind == UndoOp::Copy) {
        for (const auto &p : op.pairs) ok = copyRecursive(p.first, p.second) || ok;
    } else if (op.kind == UndoOp::Rename || op.kind == UndoOp::Move) {
        for (const auto &p : op.pairs) ok = QFile::rename(p.first, p.second) || ok;
    } else if (op.kind == UndoOp::Create) {
        for (const auto &p : op.pairs) ok = QDir().mkpath(p.second) || ok;
    }
    if (ok) m_undo.append(op);
    emit undoChanged();
    emit fsChanged();
    return ok;
}

QString FileEngine::pasteClipboardToDir(const QString &dir)
{
    const QClipboard *cb = QGuiApplication::clipboard();
    if (!cb || !cb->mimeData()) return {};
    const QMimeData *md = cb->mimeData();
    if (md->hasUrls()) {
        QStringList local;
        for (const QUrl &u : md->urls()) if (u.isLocalFile()) local << u.toLocalFile();
        const QStringList res = copyItems(local, dir);
        return res.isEmpty() ? QString() : res.first();
    }
    const QString stamp = QDateTime::currentDateTime().toString("yyyyMMdd-HHmmss");
    if (md->hasImage()) {
        const QImage img = qvariant_cast<QImage>(md->imageData());
        if (!img.isNull()) {
            const QString dst = uniqueDestPath(dir, "Pasted-Image-" + stamp + ".png");
            if (img.save(dst, "PNG")) { emit fsChanged(); return dst; }
        }
    }
    if (md->hasText() && !md->text().isEmpty()) {
        return createFile(dir, "Snippet-" + stamp + ".txt", md->text());
    }
    return {};
}

void FileEngine::copyPathsToClipboard(const QStringList &paths)
{
    QClipboard *cb = QGuiApplication::clipboard();
    if (!cb) return;
    auto *md = new QMimeData;
    QList<QUrl> urls;
    for (const QString &p : paths) urls << QUrl::fromLocalFile(p);
    md->setUrls(urls);
    md->setText(paths.join('\n'));
    cb->setMimeData(md);
}

void FileEngine::loadMeta()
{
    QFile f(m_metaFile);
    if (!f.open(QIODevice::ReadOnly)) return;
    const QJsonObject o = QJsonDocument::fromJson(f.readAll()).object();
    m_starred.clear();
    for (const QJsonValue &v : o["starred"].toArray()) m_starred << v.toString();
    m_tags.clear();
    const QJsonObject tags = o["tags"].toObject();
    for (auto it = tags.begin(); it != tags.end(); ++it) m_tags[it.key()] = it.value().toString();
}

void FileEngine::saveMeta() const
{
    QDir().mkpath(QFileInfo(m_metaFile).absolutePath());
    QJsonObject tags;
    for (auto it = m_tags.begin(); it != m_tags.end(); ++it)
        if (!it.value().isEmpty()) tags[it.key()] = it.value();
    QJsonObject root{{"starred", QJsonArray::fromStringList(m_starred)}, {"tags", tags}};
    QFile f(m_metaFile);
    if (f.open(QIODevice::WriteOnly | QIODevice::Truncate))
        f.write(QJsonDocument(root).toJson(QJsonDocument::Compact));
}

void FileEngine::toggleStar(const QString &path)
{
    if (m_starred.contains(path)) m_starred.removeAll(path);
    else m_starred << path;
    saveMeta();
    emit metaChanged();
    emit fsChanged();
}
bool FileEngine::isStarred(const QString &path) const { return m_starred.contains(path); }

QVariantList FileEngine::starredItems() const
{
    QMimeDatabase db;
    QVariantList out;
    for (const QString &p : m_starred) {
        const QFileInfo fi(p);
        if (!fi.exists()) continue;
        out.append(QVariantMap{
            {"name", fi.fileName()}, {"path", p}, {"isDir", fi.isDir()},
            {"sizeText", fi.isDir() ? "Folder" : formatSize(fi.size())},
            {"modified", fi.lastModified().toString("yyyy-MM-dd HH:mm")},
            {"icon", iconForInfo(fi, db)}, {"starred", true}, {"tag", m_tags.value(p)}
        });
    }
    return out;
}

void FileEngine::setColorTag(const QString &path, const QString &color)
{
    if (color.isEmpty()) m_tags.remove(path);
    else m_tags[path] = color;
    saveMeta();
    emit metaChanged();
    emit fsChanged();
}
QString FileEngine::colorTag(const QString &path) const { return m_tags.value(path); }

QVariantList FileEngine::previewBatchRename(const QStringList &paths, const QString &pattern,
                                            const QString &findText, const QString &replaceText) const
{
    QVariantList out;
    int idx = 1;
    for (const QString &p : paths) {
        const QFileInfo fi(p);
        const QString ext = fi.suffix().isEmpty() ? QString() : ("." + fi.suffix());
        QString nextName = fi.fileName();
        if (!pattern.trimmed().isEmpty()) {
            QString stem = pattern.trimmed();
            static const QRegularExpression hashes("(#+)");
            const auto m = hashes.match(stem);
            if (m.hasMatch())
                stem.replace(m.capturedStart(1), m.capturedLength(1),
                             QString("%1").arg(idx, m.capturedLength(1), 10, QChar('0')));
            else
                stem += QString("-%1").arg(idx);
            nextName = fi.isDir() ? stem : (stem + ext);
        } else if (!findText.isEmpty()) {
            nextName.replace(findText, replaceText);
        }
        out.append(QVariantMap{{"path", p}, {"oldName", fi.fileName()}, {"newName", nextName}});
        ++idx;
    }
    return out;
}

int FileEngine::applyBatchRename(const QStringList &paths, const QString &pattern,
                                 const QString &findText, const QString &replaceText)
{
    const QVariantList plan = previewBatchRename(paths, pattern, findText, replaceText);
    QVector<QPair<QString, QString>> pairs;
    for (const QVariant &v : plan) {
        const QVariantMap m = v.toMap();
        const QString oldPath = m["path"].toString();
        const QString newName = m["newName"].toString();
        const QFileInfo fi(oldPath);
        const QString dst = fi.dir().filePath(newName);
        if (dst != oldPath && !QFileInfo::exists(dst) && QFile::rename(oldPath, dst))
            pairs.append({oldPath, dst});
    }
    if (!pairs.isEmpty())
        pushUndo({UndoOp::Rename, QString("Batch rename %1 item(s)").arg(pairs.size()), pairs});
    return pairs.size();
}

bool FileEngine::extractArchive(const QString &archivePath, const QString &destDir)
{
    QDir().mkpath(destDir);
    QProcess p;
    p.start("bsdtar", {"-xf", archivePath, "-C", destDir});
    const bool ok = p.waitForFinished(60000) && p.exitCode() == 0;
    if (ok) emit fsChanged();
    return ok;
}

bool FileEngine::compressToArchive(const QStringList &paths, const QString &outputArchivePath)
{
    if (paths.isEmpty()) return false;
    const QFileInfo first(paths.first());
    QStringList args{"-a", "-cf", outputArchivePath, "-C", first.dir().absolutePath()};
    for (const QString &p : paths) args << QFileInfo(p).fileName();
    QProcess proc;
    proc.start("bsdtar", args);
    const bool ok = proc.waitForFinished(60000) && proc.exitCode() == 0;
    if (ok) emit fsChanged();
    return ok;
}

QVariantMap FileEngine::fileDetails(const QString &path) const
{
    const QFileInfo fi(path);
    if (!fi.exists()) return {};
    QMimeDatabase db;
    const QString perms = QString("%1%2%3")
        .arg(fi.isReadable() ? "r" : "-")
        .arg(fi.isWritable() ? "w" : "-")
        .arg(fi.isExecutable() ? "x" : "-");
    return {
        {"name", fi.fileName()},
        {"path", fi.absoluteFilePath()},
        {"isDir", fi.isDir()},
        {"sizeText", fi.isDir() ? QStringLiteral("%1 items").arg(QDir(path).count() - 2) : formatSize(fi.size())},
        {"bytes", fi.size()},
        {"modified", fi.lastModified().toString("yyyy-MM-dd HH:mm:ss")},
        {"owner", fi.owner()},
        {"permissions", perms},
        {"executable", fi.isExecutable()},
        {"mime", fi.isDir() ? "inode/directory" : db.mimeTypeForFile(fi).name()}
    };
}

QString FileEngine::computeSha256(const QString &path) const
{
    QFile f(path);
    if (!f.open(QIODevice::ReadOnly)) return {};
    QCryptographicHash hash(QCryptographicHash::Sha256);
    if (!hash.addData(&f)) return {};
    return QString::fromLatin1(hash.result().toHex());
}

QString FileEngine::readTextPreview(const QString &path, int maxBytes) const
{
    QFile f(path);
    if (!f.open(QIODevice::ReadOnly)) return {};
    const QByteArray buf = f.read(maxBytes);
    if (buf.contains('\0')) return QStringLiteral("(Binary file)");
    return QString::fromUtf8(buf);
}

bool FileEngine::setExecutable(const QString &path, bool exec)
{
    QFile f(path);
    QFileDevice::Permissions p = f.permissions();
    if (exec) p |= QFileDevice::ExeOwner | QFileDevice::ExeGroup | QFileDevice::ExeOther;
    else p &= ~(QFileDevice::ExeOwner | QFileDevice::ExeGroup | QFileDevice::ExeOther);
    return f.setPermissions(p);
}

QString FileEngine::gitSummary(const QString &dirPath) const
{
    if (QStandardPaths::findExecutable("git").isEmpty() || !QDir(dirPath).exists()) return {};
    QProcess p;
    p.setWorkingDirectory(dirPath);
    p.start("git", {"status", "-sb"});
    if (!p.waitForFinished(600) || p.exitCode() != 0) return {};
    const QList<QByteArray> lines = p.readAllStandardOutput().trimmed().split('\n');
    if (lines.isEmpty()) return {};
    QString branch = QString::fromUtf8(lines.first()).remove("## ").section("...", 0, 0);
    const int dirty = std::max<int>(0, lines.size() - 1);
    return dirty > 0 ? QString("git:%1 (%2*)").arg(branch).arg(dirty) : QString("git:%1").arg(branch);
}

void FileEngine::openItem(const QString &path)
{
    const QFileInfo fi(path);
    const QString ext = fi.suffix().toLower();
    if (QStringList{"png", "jpg", "jpeg", "webp", "svg", "bmp", "gif"}.contains(ext) &&
        !QStandardPaths::findExecutable("nova-photos").isEmpty()) {
        QProcess::startDetached("nova-photos", {path});
        return;
    }
    if (QStringList{"mp3", "flac", "ogg", "wav", "m4a", "mp4", "mkv", "webm"}.contains(ext) &&
        !QStandardPaths::findExecutable("nova-player").isEmpty()) {
        QProcess::startDetached("nova-player", {path});
        return;
    }
    QDesktopServices::openUrl(QUrl::fromLocalFile(path));
}

void FileEngine::openInTerminal(const QString &dirPath)
{
    if (!QStandardPaths::findExecutable("ghostty").isEmpty()) {
        QProcess::startDetached("ghostty", {"--working-directory=" + dirPath, "-e", "fish"});
    } else if (!QStandardPaths::findExecutable("kitty").isEmpty()) {
        QProcess::startDetached("kitty", {"--directory", dirPath});
    } else if (!QStandardPaths::findExecutable("alacritty").isEmpty()) {
        QProcess::startDetached("alacritty", {"--working-directory", dirPath});
    }
}

void FileEngine::openInEditor(const QString &path)
{
    if (!QStandardPaths::findExecutable("zeditor").isEmpty())
        QProcess::startDetached("zeditor", {path});
    else if (!QStandardPaths::findExecutable("zed").isEmpty())
        QProcess::startDetached("zed", {path});
    else
        QDesktopServices::openUrl(QUrl::fromLocalFile(path));
}

bool FileEngine::ejectDrive(const QString &device)
{
    if (QStandardPaths::findExecutable("udisksctl").isEmpty() || device.isEmpty()) return false;
    QProcess p;
    p.start("udisksctl", {"unmount", "-b", device});
    return p.waitForFinished(10000) && p.exitCode() == 0;
}

QString FileEngine::runShellCommand(const QString &cwd, const QString &command) const
{
    if (command.trimmed().isEmpty()) return {};
    QProcess p;
    p.setWorkingDirectory(cwd);
    const QString shell = !QStandardPaths::findExecutable("fish").isEmpty() ? "fish" : "sh";
    p.start(shell, {"-c", command});
    p.waitForFinished(8000);
    return QString::fromUtf8(p.readAllStandardOutput() + p.readAllStandardError()).trimmed();
}
