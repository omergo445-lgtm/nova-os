#include <QtTest>
#include <QQmlComponent>
#include <QQmlEngine>
#include <QQuickItem>
#include <QTemporaryDir>
#include "ExtensionManager.h"

class TestExtensionHost : public QObject
{
    Q_OBJECT
private slots:
    void testManifestValidationAndCrashIsolationSandbox()
    {
        QString err;
        const QVariantMap bad = ExtensionManager::parseManifest("{bad json", "/tmp", &err);
        QVERIFY(bad.isEmpty() && !err.isEmpty());

        const QByteArray validJson = R"({
            "id": "org.nova.test-pill",
            "name": "Test Pill",
            "version": "1.0.0",
            "slot": "topbar.pill",
            "entry": "Main.qml"
        })";
        const QVariantMap good = ExtensionManager::parseManifest(validJson, "/tmp", &err);
        QCOMPARE(good["id"].toString(), QStringLiteral("org.nova.test-pill"));

        // Write one valid QML extension and one deliberately broken QML extension
        QTemporaryDir tmp;
        const QString okQml = tmp.filePath("Good.qml");
        const QString brokenQml = tmp.filePath("Broken.qml");
        {
            QFile f(okQml);
            QVERIFY(f.open(QIODevice::WriteOnly));
            f.write("import QtQuick\nItem { implicitWidth: 64; implicitHeight: 22 }\n");
        }
        {
            QFile f(brokenQml);
            QVERIFY(f.open(QIODevice::WriteOnly));
            f.write("import QtQuick\nItem { THIS_IS_A_SYNTAX_ERROR @@@ }\n");
        }

        QQmlEngine engine;
        QQmlComponent slotComp(&engine);
        slotComp.loadFromModule("Nova.Core", "ExtensionSlot");
        QVERIFY2(!slotComp.isError(), qPrintable(slotComp.errorString()));

        // 1. Valid extension loads cleanly
        QScopedPointer<QObject> hostOk(slotComp.create());
        QVERIFY(hostOk != nullptr);
        hostOk->setProperty("source", QUrl::fromLocalFile(okQml));
        QCOMPARE(hostOk->property("loaded").toBool(), true);
        QCOMPARE(hostOk->property("error").toString(), QString());

        // 2. Broken extension is trapped cleanly inside ExtensionSlot without crashing host!
        hostOk->setProperty("source", QUrl::fromLocalFile(brokenQml));
        QCOMPARE(hostOk->property("loaded").toBool(), false);
        QVERIFY(!hostOk->property("error").toString().isEmpty());
    }
};

QTEST_MAIN(TestExtensionHost)
#include "tst_extensionhost.moc"
