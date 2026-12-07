#pragma once
#include <QDBusAbstractAdaptor>
#include <QObject>
#include <QQmlEngine>

/// Session-wide control surface of nova-shell (org.nova.Shell on the session bus).
/// labwc keybindings and nova-ext-studio talk to the shell through this.
class ShellService : public QObject
{
    Q_OBJECT
    QML_ELEMENT
    QML_SINGLETON
    Q_PROPERTY(int workspace READ workspace NOTIFY workspaceChanged)
    Q_PROPERTY(int workspaceCount READ workspaceCount CONSTANT)
public:
    explicit ShellService(QObject *parent = nullptr);
    int workspace() const { return m_workspace; }
    int workspaceCount() const { return 4; }

    /// Switch workspace by synthesizing the labwc "GoToDesktop" keybinding (Super+N) with wtype.
    Q_INVOKABLE void goToWorkspace(int n);
    void setWorkspaceState(int n);

signals:
    void toggleSpotlight();
    void toggleControlCenter();
    void toggleNotifications();
    void showOverview();
    void lockScreen();
    void reloadExtensions();
    void osd(const QString &kind);
    void workspaceChanged();

private:
    int m_workspace = 1;
};

class ShellAdaptor : public QDBusAbstractAdaptor
{
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.nova.Shell")
public:
    explicit ShellAdaptor(ShellService *s) : QDBusAbstractAdaptor(s), m_s(s) {}
public slots:
    void ToggleSpotlight() { emit m_s->toggleSpotlight(); }
    void ToggleControlCenter() { emit m_s->toggleControlCenter(); }
    void ToggleNotifications() { emit m_s->toggleNotifications(); }
    void ShowOverview() { emit m_s->showOverview(); }
    void LockScreen() { emit m_s->lockScreen(); }
    void ReloadExtensions() { emit m_s->reloadExtensions(); }
    void ShowOsd(const QString &kind) { emit m_s->osd(kind); }
    void SetWorkspace(int n) { m_s->setWorkspaceState(n); }
private:
    ShellService *m_s;
};
