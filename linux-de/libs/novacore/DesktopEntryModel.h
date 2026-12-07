#pragma once
#include <QAbstractListModel>
#include <QQmlEngine>
#include <QVariantMap>
#include <QVector>

struct DesktopEntry {
    QString id;       // e.g. "org.kde.kate.desktop"
    QString name;
    QString comment;
    QString icon;
    QString exec;     // raw Exec line
    QString keywords;
    bool noDisplay = false;
};

/// Parses freedesktop .desktop files and exposes them (searchable) to QML for Spotlight & Dock.
class DesktopEntryModel : public QAbstractListModel
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(QString filter READ filter WRITE setFilter NOTIFY filterChanged)
    Q_PROPERTY(int count READ rowCount NOTIFY countChanged)

public:
    enum Roles { NameRole = Qt::UserRole + 1, CommentRole, IconRole, ExecRole, IdRole };
    explicit DesktopEntryModel(QObject *parent = nullptr);

    int rowCount(const QModelIndex & = {}) const override { return m_view.size(); }
    QVariant data(const QModelIndex &index, int role) const override;
    QHash<int, QByteArray> roleNames() const override;

    QString filter() const { return m_filter; }
    void setFilter(const QString &f);

    Q_INVOKABLE void reload();
    Q_INVOKABLE bool launch(int row);
    Q_INVOKABLE bool launchById(const QString &desktopId);
    Q_INVOKABLE bool launchExec(const QString &exec);
    /// Looks up the first existing desktop id from a '|'-separated candidate list.
    Q_INVOKABLE QVariantMap entryById(const QString &candidates) const;
    /// Ranked search returning [{id,name,comment,icon,exec}] (independent of the `filter` property).
    Q_INVOKABLE QVariantList search(const QString &query, int limit = 8) const;
    /// All visible apps as [{id,name,comment,icon,exec}] (for app grids).
    Q_INVOKABLE QVariantList allApps() const;

    // Pure helpers (unit-tested)
    static DesktopEntry parseDesktopFile(const QString &path, const QString &id, bool *ok);
    static QStringList stripExec(const QString &exec);
    static int score(const DesktopEntry &e, const QString &query);

signals:
    void filterChanged();
    void countChanged();

private:
    void applyFilter();
    QVector<DesktopEntry> m_all, m_view;
    QString m_filter;
};
