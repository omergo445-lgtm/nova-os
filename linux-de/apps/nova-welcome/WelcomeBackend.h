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
    Q_PROPERTY(QVariantList catalog READ catalog CONSTANT)
    Q_PROPERTY(bool installing READ installing NOTIFY installingChanged)
    Q_PROPERTY(QString logText READ logText NOTIFY logChanged)
public:
    explicit WelcomeBackend(QObject *parent = nullptr);

    bool isUpgrade() const { return !m_prevVersion.isEmpty() && m_prevVersion != currentVersion(); }
    QString previousVersion() const { return m_prevVersion; }
    QString currentVersion() const { return QStringLiteral(NOVA_DE_VERSION); }
    QVariantList catalog() const { return m_catalog; }
    bool installing() const { return m_installing; }
    QString logText() const { return m_log; }

    /// Returns true if OOBE or post-upgrade wizard needs to run.
    static bool needsRun();

    Q_INVOKABLE void applyPresets();
    Q_INVOKABLE void installSelected(const QStringList &appIds);
    Q_INVOKABLE void markCompleted();

signals:
    void installingChanged();
    void logChanged();
    void installFinished(bool ok);

private:
    QString m_prevVersion;
    QVariantList m_catalog;
    bool m_installing = false;
    QString m_log;
};
