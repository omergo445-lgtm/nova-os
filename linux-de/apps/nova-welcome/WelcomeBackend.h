#pragma once
#include <QObject>
#include <QProcess>
#include <QQmlEngine>
#include <QVariantList>

class WelcomeBackend : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(bool isUpgrade READ isUpgrade CONSTANT)
    Q_PROPERTY(QString previousVersion READ previousVersion CONSTANT)
    Q_PROPERTY(QString currentVersion READ currentVersion CONSTANT)
    Q_PROPERTY(QVariantList catalog READ catalog NOTIFY catalogChanged)
    Q_PROPERTY(QVariantList storeResults READ storeResults NOTIFY storeResultsChanged)
    Q_PROPERTY(bool searching READ searching NOTIFY searchingChanged)
    Q_PROPERTY(bool installing READ installing NOTIFY installingChanged)
    Q_PROPERTY(QString logText READ logText NOTIFY logChanged)
public:
    explicit WelcomeBackend(QObject *parent = nullptr);

    bool isUpgrade() const { return !m_prevVersion.isEmpty() && m_prevVersion != currentVersion(); }
    QString previousVersion() const { return m_prevVersion; }
    QString currentVersion() const { return QStringLiteral(NOVA_DE_VERSION); }
    QVariantList catalog() const { return m_catalog; }
    QVariantList storeResults() const { return m_storeResults; }
    bool searching() const { return m_searching; }
    bool installing() const { return m_installing; }
    QString logText() const { return m_log; }

    /// Returns true if OOBE or post-upgrade wizard needs to run.
    static bool needsRun();

    Q_INVOKABLE void refreshCatalog();
    Q_INVOKABLE bool openStore(const QString &tab = QString(), const QString &query = QString());
    Q_INVOKABLE void searchArchPackages(const QString &query);
    Q_INVOKABLE void applyPresets();
    Q_INVOKABLE void installSelected(const QStringList &appIds, const QStringList &extraPacmanPkgs = {});
    Q_INVOKABLE void markCompleted();

signals:
    void catalogChanged();
    void storeResultsChanged();
    void searchingChanged();
    void installingChanged();
    void logChanged();
    void installFinished(bool ok);

private:
    static bool isBinaryInstalled(const QString &checkSpec);
    static bool isPacmanInstalled(const QString &pkg);

    QString m_prevVersion;
    QVariantList m_catalog;
    QVariantList m_storeResults;
    bool m_searching = false;
    bool m_installing = false;
    QString m_log;
};
