#include "CaptureBackend.h"
#include <QDateTime>
#include <QDir>
#include <QStandardPaths>
#include <QTimer>

CaptureBackend::CaptureBackend(QObject *parent) : QObject(parent) {}

QString CaptureBackend::nextOutputPath(const QString &ext) const
{
    const QString dir = QStandardPaths::writableLocation(QStandardPaths::PicturesLocation) + "/Screenshots";
    QDir().mkpath(dir);
    return dir + "/NOVA-" + QDateTime::currentDateTime().toString("yyyyMMdd-HHmmss") + "." + ext;
}

void CaptureBackend::finishShot(const QString &outPath, int exitCode)
{
    if (exitCode == 0) {
        m_lastSaved = outPath;
        m_status = "Saved " + outPath;
        emit lastSavedChanged();
        if (!QStandardPaths::findExecutable("wl-copy").isEmpty())
            QProcess::startDetached("sh", {"-c", "wl-copy < \"" + outPath + "\""});
        if (!QStandardPaths::findExecutable("notify-send").isEmpty())
            QProcess::startDetached("notify-send", {"NOVA Capture", "Saved to " + outPath});
    } else {
        m_status = "Capture canceled or grim/slurp unavailable";
    }
    emit statusChanged();
}

void CaptureBackend::captureFullScreen(int delaySec)
{
    m_status = delaySec > 0 ? QString("Capturing in %1s…").arg(delaySec) : "Capturing screen…";
    emit statusChanged();
    QTimer::singleShot(delaySec * 1000, this, [this] {
        const QString out = nextOutputPath("png");
        auto *p = new QProcess(this);
        connect(p, &QProcess::finished, this, [this, p, out](int code) {
            finishShot(out, code);
            p->deleteLater();
        });
        p->start("grim", {out});
    });
}

void CaptureBackend::captureRegion()
{
    const QString out = nextOutputPath("png");
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, this, [this, p, out](int code) {
        finishShot(out, code);
        p->deleteLater();
    });
    p->start("sh", {"-c", "GEOM=$(slurp) && grim -g \"$GEOM\" \"" + out + "\""});
}

void CaptureBackend::toggleRecording()
{
    if (m_recorder) {
        m_recorder->terminate();
        m_recorder->waitForFinished(2000);
        m_recorder->deleteLater();
        m_recorder = nullptr;
        m_lastSaved = m_recordPath;
        m_status = "Saved recording " + m_recordPath;
        emit recordingChanged();
        emit lastSavedChanged();
        emit statusChanged();
        return;
    }
    m_recordPath = nextOutputPath("mp4");
    m_recorder = new QProcess(this);
    m_recorder->start("wf-recorder", {"-f", m_recordPath});
    m_status = "Recording screen to " + m_recordPath + "…";
    emit recordingChanged();
    emit statusChanged();
}
