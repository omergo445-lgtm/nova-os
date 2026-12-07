#pragma once
#include <QObject>
#include <QQmlEngine>
#include <QVariantList>
#include <QVariantMap>
#include <QVector>

/**
 * FileEngine: multi-capability zero-GTK C++20 backend for Nova Files.
 * Combines GNOME Files (Starred, Ctrl+Z/Ctrl+Y Undo/Redo, freedesktop Trash + Restore, permissions/SHA256),
 * Windows 11 Explorer (Home Drives capacity bars, Ctrl+V direct clipboard image/text paste),
 * macOS Finder (Miller Columns backing, Quick Look text/image preview, Color Tags),
 * and Dolphin (Dual-Pane backing, Batch Rename, Archive extract/compress, Git folder status, Terminal sync).
 */
class FileEngine : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(bool canUndo READ canUndo NOTIFY undoChanged)
    Q_PROPERTY(bool canRedo READ canRedo NOTIFY undoChanged)
    Q_PROPERTY(QString undoLabel READ undoLabel NOTIFY undoChanged)
    Q_PROPERTY(QString homePath READ homePath CONSTANT)
    Q_PROPERTY(QString trashRoot READ trashRoot WRITE setTrashRoot NOTIFY metaChanged)

public:
    explicit FileEngine(QObject *parent = nullptr);

    bool canUndo() const { return !m_undo.isEmpty(); }
    bool canRedo() const { return !m_redo.isEmpty(); }
    QString undoLabel() const { return m_undo.isEmpty() ? QString() : m_undo.last().label; }
    QString homePath() const;
    QString trashRoot() const { return m_trashRoot; }
    void setTrashRoot(const QString &path);

    // Navigation & listing
    Q_INVOKABLE QVariantList listDir(const QString &path, bool showHidden = false,
                                     const QString &sortBy = "name", const QString &tagFilter = "") const;
    Q_INVOKABLE QVariantList listTrash() const;
    Q_INVOKABLE QVariantList quickPlaces() const;
    Q_INVOKABLE QVariantList drives() const;
    Q_INVOKABLE QVariantList breadcrumbs(const QString &path) const;
    Q_INVOKABLE QString parentPath(const QString &path) const;
    Q_INVOKABLE bool isDirectory(const QString &path) const;

    // CRUD + Undoable operations
    Q_INVOKABLE QString createFolder(const QString &dir, const QString &name);
    Q_INVOKABLE QString createFile(const QString &dir, const QString &name, const QString &content = {});
    Q_INVOKABLE QString renameItem(const QString &path, const QString &newName);
    Q_INVOKABLE QStringList copyItems(const QStringList &paths, const QString &destDir);
    Q_INVOKABLE QStringList moveItems(const QStringList &paths, const QString &destDir);
    Q_INVOKABLE QStringList trashItems(const QStringList &paths);
    Q_INVOKABLE bool restoreTrashItem(const QString &trashFileName);
    Q_INVOKABLE void emptyTrash();
    Q_INVOKABLE bool undo();
    Q_INVOKABLE bool redo();

    // Direct clipboard paste (URIs, Image -> PNG, Text -> TXT)
    Q_INVOKABLE QString pasteClipboardToDir(const QString &dir);
    Q_INVOKABLE void copyPathsToClipboard(const QStringList &paths);

    // Stars & Color Tags
    Q_INVOKABLE void toggleStar(const QString &path);
    Q_INVOKABLE bool isStarred(const QString &path) const;
    Q_INVOKABLE QVariantList starredItems() const;
    Q_INVOKABLE void setColorTag(const QString &path, const QString &color);
    Q_INVOKABLE QString colorTag(const QString &path) const;

    // Batch Rename
    Q_INVOKABLE QVariantList previewBatchRename(const QStringList &paths, const QString &pattern,
                                                const QString &findText, const QString &replaceText) const;
    Q_INVOKABLE int applyBatchRename(const QStringList &paths, const QString &pattern,
                                     const QString &findText, const QString &replaceText);

    // Archives, Checksums, Permissions, Git & Quick Look
    Q_INVOKABLE bool extractArchive(const QString &archivePath, const QString &destDir);
    Q_INVOKABLE bool compressToArchive(const QStringList &paths, const QString &outputArchivePath);
    Q_INVOKABLE QVariantMap fileDetails(const QString &path) const;
    Q_INVOKABLE QString computeSha256(const QString &path) const;
    Q_INVOKABLE QString readTextPreview(const QString &path, int maxBytes = 32768) const;
    Q_INVOKABLE bool setExecutable(const QString &path, bool exec);
    Q_INVOKABLE QString gitSummary(const QString &dirPath) const;

    // External openers & embedded command runner
    Q_INVOKABLE void openItem(const QString &path);
    Q_INVOKABLE void openInTerminal(const QString &dirPath);
    Q_INVOKABLE void openInEditor(const QString &path);
    Q_INVOKABLE bool ejectDrive(const QString &device);
    Q_INVOKABLE QString runShellCommand(const QString &cwd, const QString &command) const;

    static QString formatSize(qint64 bytes);

signals:
    void undoChanged();
    void fsChanged();
    void metaChanged();

private:
    struct UndoOp {
        enum Kind { Create, Rename, Copy, Move, Trash };
        Kind kind;
        QString label;
        QVector<QPair<QString, QString>> pairs; // (before, after) or (trashName, origPath)
    };

    void pushUndo(const UndoOp &op);
    bool applyInverse(const UndoOp &op, UndoOp *reverseOut);
    void loadMeta();
    void saveMeta() const;
    static bool copyRecursive(const QString &src, const QString &dst);
    static QString uniqueDestPath(const QString &destDir, const QString &baseName);

    QString m_trashRoot;
    QString m_metaFile;
    QStringList m_starred;
    QHash<QString, QString> m_tags;
    QVector<UndoOp> m_undo, m_redo;
};
