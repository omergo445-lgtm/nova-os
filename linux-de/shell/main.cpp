#include <QGuiApplication>
#include <QIcon>
#include <QQmlApplicationEngine>
#include <QQuickStyle>
#include <QTimer>
#include "ThemeIconProvider.h"

#ifdef NOVA_HAVE_LAYERSHELL
#include <LayerShellQt/Shell>
#endif

int main(int argc, char **argv)
{
#ifdef NOVA_HAVE_LAYERSHELL
    // Must run before QGuiApplication so Qt creates layer-shell surfaces.
    LayerShellQt::Shell::useLayerShell();
#endif
    qputenv("QT_QUICK_CONTROLS_STYLE", "Basic");
    QGuiApplication app(argc, argv);
    app.setApplicationName(QStringLiteral("nova-shell"));
    app.setOrganizationName(QStringLiteral("nova-de"));
    app.setQuitOnLastWindowClosed(false);
    QQuickStyle::setStyle(QStringLiteral("Basic"));
    ThemeIconProvider::applyIconTheme();

    QQmlApplicationEngine engine;
    engine.addImageProvider(QStringLiteral("nicon"), new ThemeIconProvider);
    QObject::connect(&engine, &QQmlApplicationEngine::objectCreationFailed, &app,
                     [] { QCoreApplication::exit(1); }, Qt::QueuedConnection);
    engine.loadFromModule("NovaShell", "Main");
    if (engine.rootObjects().isEmpty())
        return 1;
    if (qEnvironmentVariableIsSet("NOVA_SMOKE"))
        QTimer::singleShot(2000, &app, &QCoreApplication::quit);
    return app.exec();
}
