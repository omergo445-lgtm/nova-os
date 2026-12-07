#include <QtTest>
#include <QTemporaryDir>
#include "FileEngine.h"

class TestFileEngine : public QObject
{
    Q_OBJECT
private slots:
    void testCrudUndoRedoTrashAndBatchRename()
    {
        QTemporaryDir tmp;
        QTemporaryDir trashTmp;
        QVERIFY(tmp.isValid() && trashTmp.isValid());

        FileEngine fe;
        fe.setTrashRoot(trashTmp.path());

        // 1. Create folder & file
        const QString sub = fe.createFolder(tmp.path(), "Projects");
        QVERIFY(QDir(sub).exists());
        const QString note = fe.createFile(tmp.path(), "notes.md", "NOVA DE");
        QVERIFY(QFile::exists(note));
        QCOMPARE(fe.computeSha256(note).size(), 64);

        // 2. Rename + Undo + Redo
        const QString renamed = fe.renameItem(note, "readme.md");
        QVERIFY(QFile::exists(renamed));
        QVERIFY(!QFile::exists(note));
        QVERIFY(fe.undo());
        QVERIFY(QFile::exists(note));
        QVERIFY(fe.redo());
        QVERIFY(QFile::exists(renamed));

        // 3. Copy + Move
        const QStringList copied = fe.copyItems({renamed}, sub);
        QCOMPARE(copied.size(), 1);
        QVERIFY(QFile::exists(copied.first()));

        // 4. Trash + Restore via Undo
        const QStringList trashed = fe.trashItems({renamed});
        QCOMPARE(trashed.size(), 1);
        QVERIFY(!QFile::exists(renamed));
        QCOMPARE(fe.listTrash().size(), 1);
        QVERIFY(fe.undo());
        QVERIFY(QFile::exists(renamed));

        // 5. Batch Rename with ### numbering
        const QString a = fe.createFile(sub, "imgA.png", "1");
        const QString b = fe.createFile(sub, "imgB.png", "2");
        const int count = fe.applyBatchRename({a, b}, "Shot-###", "", "");
        QCOMPARE(count, 2);
        QVERIFY(QFile::exists(sub + "/Shot-001.png"));
        QVERIFY(QFile::exists(sub + "/Shot-002.png"));
    }
};

QTEST_MAIN(TestFileEngine)
#include "tst_fileengine.moc"
