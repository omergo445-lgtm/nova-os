#pragma once
#include <QObject>
#include <QProcess>
#include <QQmlEngine>

class CaptureBackend : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    Q_PROPERTY(bool recording READ recording NOTIFY recordingChanged)
    Q_PROPERTY(QString lastSaved READ lastSaved NOTIFY lastSavedChanged)
    Q_PROPERTY(QString statusText READ statusText NOTIFY statusChanged)
public:
    explicit CaptureBackend(QObject *parent = nullptr);
    bool recording() const { return m_recorder != nullptr; }
    QString lastSaved() const { return m_lastSaved; }
    QString statusText() const { return m_status; }

    Q_INVOKABLE void captureFullScreen(int delaySec = 0);
    Q_INVOKABLE void captureRegion();
    Q_INVOKABLE void toggleRecording();

signals:
    void recordingChanged();
    void lastSavedChanged();
    void statusChanged();

private:
    QString nextOutputPath(const QString &ext) const;
    void finishShot(const QString &outPath, int exitCode);

    QProcess *m_recorder = nullptr;
    QString m_recordPath, m_lastSaved, m_status = "Ready";
};
