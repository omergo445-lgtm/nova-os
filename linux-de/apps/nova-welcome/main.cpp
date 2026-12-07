#include <QGuiApplication>
#include <QQmlApplicationEngine>
#include <QQuickStyle>
#include <QTimer>
#include "ThemeIconProvider.h"
#include "WelcomeBackend.h"

int main(int argc, char **argv)
{
    qputenv("QT_QUICK_CONTROLS_STYLE", "Basic");
    QGuiApplication app(argc, argv);
    app.setApplicationName("nova-welcome");
    app.setOrganizationName("nova-de");

    if (app.arguments().contains("--check") && !WelcomeBackend::needsRun())
        return 0;

    QQuickStyle::setStyle("Basic");
    ThemeIconProvider::applyIconTheme();

    QQmlApplicationEngine engine;
    engine.addImageProvider("nicon", new ThemeIconProvider);
    QObject::connect(&engine, &QQmlApplicationEngine::objectCreationFailed, &app,
                     [] { QCoreApplication::exit(1); }, Qt::QueuedConnection);
    engine.loadFromModule("NovaWelcome", "Main");
    if (engine.rootObjects().isEmpty()) return 1;
    if (qEnvironmentVariableIsSet("NOVA_SMOKE"))
        QTimer::singleShot(1500, &app, &QCoreApplication::quit);
    return app.exec();
}
