#include "ShellService.h"
#include <QDBusConnection>
#include <QProcess>
#include <QStandardPaths>

ShellService::ShellService(QObject *parent) : QObject(parent)
{
    new ShellAdaptor(this);
    auto bus = QDBusConnection::sessionBus();
    if (!bus.registerService("org.nova.Shell"))
        qWarning("NOVA: org.nova.Shell already registered (is nova-shell already running?)");
    bus.registerObject("/org/nova/Shell", this);
}

void ShellService::setWorkspaceState(int n)
{
    if (n < 1 || n > workspaceCount() || n == m_workspace) return;
    m_workspace = n;
    emit workspaceChanged();
}

void ShellService::goToWorkspace(int n)
{
    setWorkspaceState(n);
    // labwc binds Super+1..4 to GoToDesktop; wtype injects those keys through virtual-keyboard.
    if (!QStandardPaths::findExecutable("wtype").isEmpty())
        QProcess::startDetached("wtype", {"-M", "logo", "-k", QString::number(n), "-m", "logo"});
}
