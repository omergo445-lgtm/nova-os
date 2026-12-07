nova_add_app(
    NAME nova-welcome
    URI NovaWelcome
    MAIN main.cpp
    SOURCES
        WelcomeBackend.h WelcomeBackend.cpp
    QML_FILES
        Main.qml
)
