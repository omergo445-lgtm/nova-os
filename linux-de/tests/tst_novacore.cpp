#include <QtTest>
#include <QImage>
#include <QTemporaryDir>
#include "NovaTheme.h"
#include "SystemBridge.h"
#include "DesktopEntryModel.h"
#include "MathEval.h"
#include "FileSearch.h"
#include "MprisBridge.h"

class TestNovaCore : public QObject
{
    Q_OBJECT
private slots:
    void testAdaptiveScrimAndLuminance()
    {
        QImage darkImg(16, 16, QImage::Format_RGB32);
        darkImg.fill(QColor(10, 14, 24));
        QImage brightImg(16, 16, QImage::Format_RGB32);
        brightImg.fill(QColor(240, 245, 255));

        const qreal darkLum = NovaTheme::relativeLuminance(darkImg);
        const qreal brightLum = NovaTheme::relativeLuminance(brightImg);
        QVERIFY(brightLum > darkLum);
        QVERIFY(NovaTheme::solveScrim("dark", brightLum) > NovaTheme::solveScrim("dark", darkLum));
    }

    void testLiteGpuRecommendation()
    {
        QVERIFY(NovaTheme::recommendLiteGpu(4096, false));
        QVERIFY(NovaTheme::recommendLiteGpu(16384, true));
        QVERIFY(!NovaTheme::recommendLiteGpu(16384, false));
    }

    void testProcAndWpctlParsers()
    {
        const auto a = SystemBridge::parseCpuStat("cpu  100 0 50 850 0 0 0 0\n");
        const auto b = SystemBridge::parseCpuStat("cpu  200 0 100 1700 0 0 0 0\n");
        const double cpu = SystemBridge::cpuPercentBetween(a, b);
        QVERIFY(qAbs(cpu - 15.0) < 0.5);

        const auto [tot, avail] = SystemBridge::parseMeminfo("MemTotal:       16384000 kB\nMemAvailable:    8192000 kB\n");
        QCOMPARE(tot, 16384000ULL);
        QCOMPARE(avail, 8192000ULL);

        int vol = 0; bool muted = false;
        SystemBridge::parseWpctlVolume("Volume: 0.75 [MUTED]", &vol, &muted);
        QCOMPARE(vol, 75);
        QVERIFY(muted);
    }

    void testDesktopParserAndMathEval()
    {
        QTemporaryDir tmp;
        const QString df = tmp.filePath("helium.desktop");
        QFile f(df);
        QVERIFY(f.open(QIODevice::WriteOnly));
        f.write("[Desktop Entry]\nType=Application\nName=Helium Browser\nExec=helium-browser %U\nIcon=web-browser\nKeywords=browser;privacy;\n");
        f.close();

        bool ok = false;
        const DesktopEntry e = DesktopEntryModel::parseDesktopFile(df, "helium.desktop", &ok);
        QVERIFY(ok);
        QCOMPARE(e.name, QStringLiteral("Helium Browser"));
        QCOMPARE(DesktopEntryModel::stripExec(e.exec), QStringList{"helium-browser"});
        QVERIFY(DesktopEntryModel::score(e, "privacy") > 0);

        QCOMPARE(MathEval::evaluate("(12 + 8) * 4"), QStringLiteral("80"));
        QCOMPARE(MathEval::evaluate("32f to c"), QStringLiteral("0 C"));
        QCOMPARE(MathEval::evaluate("2 gb to mb"), QStringLiteral("2048 MB"));
        QCOMPARE(MathEval::evaluate("hello"), QString());
    }

    void testFileSearchAndMprisPicker()
    {
        QTemporaryDir tmp;
        QFile f(tmp.filePath("nova-manifesto.md"));
        QVERIFY(f.open(QIODevice::WriteOnly));
        f.write("hello");
        f.close();

        const QVariantList hits = FileSearch::searchSync(tmp.path(), "manifesto", 10);
        QCOMPARE(hits.size(), 1);

        QHash<QString, QString> st{
            {"org.mpris.MediaPlayer2.paused", "Paused"},
            {"org.mpris.MediaPlayer2.novaplayer", "Playing"}
        };
        QCOMPARE(MprisBridge::pickPlayer(st.keys(), st), QStringLiteral("org.mpris.MediaPlayer2.novaplayer"));
    }
};

QTEST_MAIN(TestNovaCore)
#include "tst_novacore.moc"
