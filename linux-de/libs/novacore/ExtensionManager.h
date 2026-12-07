#pragma once
#include <QObject>
#include <QQmlEngine>
#include <QVariantList>
#include <QVariantMap>

/**
 * ExtensionManager: discovers, validates and scaffolds NOVA extensions.
 * An extension is a directory with manifest.json + a QML entry file. The shell loads each
 * one through ExtensionSlot.qml, which traps load errors so a bad extension can never take
 * the shell down. (Crash isolation, not security isolation: extensions are trusted code.)
 */
class ExtensionManager : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(QVariantList extensions READ extensions NOTIFY extensionsChanged)
    Q_PROPERTY(QString userDir READ userDir CONSTANT)
public:
    explicit ExtensionManager(QObject *parent = nullptr);

    QVariantList extensions() const { return m_extensions; }
    QString userDir() const;

    Q_INVOKABLE void reload();
    Q_INVOKABLE QVariantList forSlot(const QString &slot) const;      // enabled+valid entries for a slot
    Q_INVOKABLE QVariantList spotlightCommands() const;               // [{title, exec, extension}]
    Q_INVOKABLE void setEnabled(const QString &id, bool enabled);
    Q_INVOKABLE QVariantMap scaffold(const QString &slot, const QString &name);
    Q_INVOKABLE QString readFile(const QString &path) const;
    Q_INVOKABLE bool writeFile(const QString &path, const QString &text) const;
    Q_INVOKABLE QString exportBundle(const QString &id);
    Q_INVOKABLE bool importBundle(const QString &bundlePath);
    Q_INVOKABLE bool removeExtension(const QString &id);
    Q_INVOKABLE void reloadShell();        // asks nova-shell over D-Bus to hot-reload extensions
    Q_INVOKABLE void clearComponentCache();

    static QStringList validSlots();
    /// Validates a manifest. On success returns the normalized map; on failure `error` is set.
    static QVariantMap parseManifest(const QByteArray &json, const QString &dir, QString *error);
    static bool validId(const QString &id);
    static QString slugify(const QString &name);

signals:
    void extensionsChanged();

private:
    QVariantList m_extensions;
};
