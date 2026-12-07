#include "ExtensionManager.h"
#include "NovaTheme.h"
#include <QDBusConnection>
#include <QDBusInterface>
#include <QDir>
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QProcess>
#include <QRegularExpression>
#include <QSettings>
#include <QStandardPaths>
#include <QUrl>

QStringList ExtensionManager::validSlots()
{
    return {"topbar.pill", "controlcenter.tile", "desktop.widget", "dock.applet", "spotlight.command"};
}

bool ExtensionManager::validId(const QString &id)
{
    static const QRegularExpression re("^[a-z0-9]+(\\.[a-z0-9\\-]+)+$");
    return re.match(id).hasMatch();
}

QString ExtensionManager::slugify(const QString &name)
{
    QString s = name.toLower().trimmed();
    s.replace(QRegularExpression("[^a-z0-9]+"), "-");
    s.remove(QRegularExpression("^-+|-+$"));
    return s.isEmpty() ? QStringLiteral("extension") : s;
}

QVariantMap ExtensionManager::parseManifest(const QByteArray &json, const QString &dir, QString *error)
{
    QJsonParseError pe;
    const QJsonDocument doc = QJsonDocument::fromJson(json, &pe);
    if (pe.error != QJsonParseError::NoError || !doc.isObject()) {
        if (error) *error = "manifest.json is not valid JSON: " + pe.errorString();
        return {};
    }
    const QJsonObject o = doc.object();
    const QString id = o["id"].toString(), name = o["name"].toString(), slot = o["slot"].toString();
    if (!validId(id)) { if (error) *error = "invalid or missing 'id' (use reverse-dns, e.g. org.me.thing)"; return {}; }
    if (name.isEmpty()) { if (error) *error = "missing 'name'"; return {}; }
    if (!validSlots().contains(slot)) { if (error) *error = "unknown slot '" + slot + "'"; return {}; }

    QVariantMap m{{"id", id}, {"name", name}, {"version", o["version"].toString("0.0.0")},
                  {"slot", slot}, {"path", dir}, {"description", o["description"].toString()},
                  {"permissions", o["permissions"].toArray().toVariantList()}};
    if (slot == "spotlight.command") {
        QVariantList cmds;
        for (const QJsonValue &v : o["commands"].toArray()) {
            const QJsonObject c = v.toObject();
            if (c["title"].toString().isEmpty() || c["exec"].toString().isEmpty()) continue;
            cmds.append(QVariantMap{{"title", c["title"].toString()}, {"exec", c["exec"].toString()}, {"extension", id}});
        }
        if (cmds.isEmpty()) { if (error) *error = "spotlight.command needs a non-empty 'commands' array"; return {}; }
        m["commands"] = cmds;
    } else {
        const QString entry = o["entry"].toString();
        if (!entry.endsWith(".qml") || entry.contains("..") || entry.startsWith('/')) {
            if (error) *error = "'entry' must be a relative .qml file inside the extension folder";
            return {};
        }
        m["entry"] = entry;
        m["source"] = QUrl::fromLocalFile(dir + "/" + entry).toString();
    }
    return m;
}

ExtensionManager::ExtensionManager(QObject *parent) : QObject(parent) { reload(); }

QString ExtensionManager::userDir() const
{
    return QStandardPaths::writableLocation(QStandardPaths::GenericDataLocation) + "/nova-de/extensions";
}

void ExtensionManager::reload()
{
    QSettings s(NovaTheme::configDir() + "/config.ini", QSettings::IniFormat);
    const QStringList disabled = s.value("extensions/disabled").toStringList();
    QVariantList out;
    QStringList seen;
    for (const QString &root : {userDir(), NovaTheme::dataDir() + "/extensions"}) {
        QDir d(root);
        for (const QString &sub : d.entryList(QDir::Dirs | QDir::NoDotAndDotDot, QDir::Name)) {
            const QString dir = d.absoluteFilePath(sub);
            QFile f(dir + "/manifest.json");
            QVariantMap m;
            QString err;
            if (!f.open(QIODevice::ReadOnly)) err = "manifest.json not found";
            else m = parseManifest(f.readAll(), dir, &err);
            if (m.isEmpty()) {
                m = {{"id", sub}, {"name", sub}, {"path", dir}, {"valid", false}, {"error", err}, {"enabled", false}};
            } else {
                if (seen.contains(m["id"].toString())) continue;   // user dir overrides system dir
                m["valid"] = true;
                m["error"] = QString();
                m["enabled"] = !disabled.contains(m["id"].toString());
            }
            m["user"] = root == userDir();
            seen << m["id"].toString();
            out.append(m);
        }
    }
    m_extensions = out;
    emit extensionsChanged();
}

QVariantList ExtensionManager::forSlot(const QString &slot) const
{
    QVariantList out;
    for (const QVariant &v : m_extensions) {
        const QVariantMap m = v.toMap();
        if (m["valid"].toBool() && m["enabled"].toBool() && m["slot"].toString() == slot) out.append(m);
    }
    return out;
}

QVariantList ExtensionManager::spotlightCommands() const
{
    QVariantList out;
    for (const QVariant &v : forSlot("spotlight.command"))
        out.append(v.toMap()["commands"].toList());
    return out;
}

void ExtensionManager::setEnabled(const QString &id, bool enabled)
{
    QSettings s(NovaTheme::configDir() + "/config.ini", QSettings::IniFormat);
    QStringList disabled = s.value("extensions/disabled").toStringList();
    disabled.removeAll(id);
    if (!enabled) disabled << id;
    s.setValue("extensions/disabled", disabled);
    s.sync();
    reload();
}

static QString templateFor(const QString &slot, const QString &name)
{
    const QString header = "import QtQuick\nimport Nova.Core\n\n";
    if (slot == "topbar.pill")
        return header + QString(
            "// Top-bar pill: sized by its content. Use NovaTheme for colors.\n"
            "Rectangle {\n    implicitWidth: label.implicitWidth + 20\n    implicitHeight: 22\n    radius: 11\n"
            "    color: NovaTheme.hover\n    Text {\n        id: label\n        anchors.centerIn: parent\n"
            "        text: \"%1\"\n        color: NovaTheme.ink\n        font.pixelSize: 12\n    }\n}\n").arg(name);
    if (slot == "controlcenter.tile")
        return header + QString(
            "// Control Center tile (148 x 56)\nRectangle {\n    property bool on: false\n    implicitWidth: 148\n    implicitHeight: 56\n"
            "    radius: 14\n    color: on ? NovaTheme.accent : NovaTheme.hover\n"
            "    Text { anchors.centerIn: parent; text: \"%1\"; color: parent.on ? \"white\" : NovaTheme.ink; font.pixelSize: 13 }\n"
            "    MouseArea { anchors.fill: parent; onClicked: parent.on = !parent.on }\n}\n").arg(name);
    if (slot == "desktop.widget")
        return header + QString(
            "// Desktop widget (220 x 120)\nGlassSurface {\n    implicitWidth: 220\n    implicitHeight: 120\n    radius: 22\n"
            "    Text { anchors.centerIn: parent; text: \"%1\"; color: NovaTheme.ink; font.pixelSize: 16 }\n}\n").arg(name);
    return header + QString(
        "// Dock applet (48 x 48)\nRectangle {\n    implicitWidth: 48\n    implicitHeight: 48\n    radius: 12\n    color: NovaTheme.hover\n"
        "    Text { anchors.centerIn: parent; text: \"%1\".charAt(0); color: NovaTheme.ink; font.pixelSize: 20 }\n}\n").arg(name);
}

QVariantMap ExtensionManager::scaffold(const QString &slot, const QString &name)
{
    if (!validSlots().contains(slot)) return {{"ok", false}, {"error", "unknown slot"}};
    const QString slug = slugify(name);
    const QString id = "org.user." + slug;
    const QString dir = userDir() + "/" + slug;
    if (QDir(dir).exists()) return {{"ok", false}, {"error", "an extension named '" + slug + "' already exists"}};
    QDir().mkpath(dir);

    QJsonObject manifest{{"id", id}, {"name", name}, {"version", "1.0.0"}, {"slot", slot},
                         {"description", "Created with Nova Extension Studio"},
                         {"permissions", QJsonArray{"system.telemetry"}}};
    if (slot == "spotlight.command")
        manifest["commands"] = QJsonArray{QJsonObject{{"title", name}, {"exec", "notify-send Hello"}}};
    else
        manifest["entry"] = "Main.qml";
    writeFile(dir + "/manifest.json", QString::fromUtf8(QJsonDocument(manifest).toJson(QJsonDocument::Indented)));
    if (slot != "spotlight.command") writeFile(dir + "/Main.qml", templateFor(slot, name));
    reload();
    return {{"ok", true}, {"path", dir}, {"id", id}};
}

QString ExtensionManager::readFile(const QString &path) const
{
    QFile f(path);
    return f.open(QIODevice::ReadOnly) ? QString::fromUtf8(f.readAll()) : QString();
}

bool ExtensionManager::writeFile(const QString &path, const QString &text) const
{
    QFile f(path);
    if (!f.open(QIODevice::WriteOnly | QIODevice::Truncate)) return false;
    f.write(text.toUtf8());
    return true;
}

QString ExtensionManager::exportBundle(const QString &id)
{
    for (const QVariant &v : std::as_const(m_extensions)) {
        const QVariantMap m = v.toMap();
        if (m["id"].toString() != id) continue;
        const QString out = QStandardPaths::writableLocation(QStandardPaths::HomeLocation) + "/" + id + ".novaext";
        QProcess p;
        p.start("bsdtar", {"-a", "-cf", out, "-C", m["path"].toString(), "."});
        if (p.waitForFinished(15000) && p.exitCode() == 0) return out;
        return {};
    }
    return {};
}

bool ExtensionManager::importBundle(const QString &bundlePath)
{
    const QString tmp = QStandardPaths::writableLocation(QStandardPaths::TempLocation) + "/novaext-import";
    QDir(tmp).removeRecursively();
    QDir().mkpath(tmp);
    QProcess p;
    p.start("bsdtar", {"-xf", bundlePath, "-C", tmp});
    if (!p.waitForFinished(15000) || p.exitCode() != 0) return false;
    QFile f(tmp + "/manifest.json");
    QString err;
    if (!f.open(QIODevice::ReadOnly)) return false;
    const QVariantMap m = parseManifest(f.readAll(), tmp, &err);
    if (m.isEmpty()) return false;
    const QString dest = userDir() + "/" + slugify(m["id"].toString());
    QDir().mkpath(userDir());
    QDir(dest).removeRecursively();
    const bool ok = QDir().rename(tmp, dest);
    reload();
    return ok;
}

bool ExtensionManager::removeExtension(const QString &id)
{
    for (const QVariant &v : std::as_const(m_extensions)) {
        const QVariantMap m = v.toMap();
        if (m["id"].toString() == id && m["user"].toBool()) {
            const bool ok = QDir(m["path"].toString()).removeRecursively();
            reload();
            return ok;
        }
    }
    return false;
}

void ExtensionManager::reloadShell()
{
    QDBusInterface iface("org.nova.Shell", "/org/nova/Shell", "org.nova.Shell", QDBusConnection::sessionBus());
    if (iface.isValid()) iface.asyncCall("ReloadExtensions");
}

void ExtensionManager::clearComponentCache()
{
    if (QQmlEngine *e = qmlEngine(this)) e->clearComponentCache();
}
