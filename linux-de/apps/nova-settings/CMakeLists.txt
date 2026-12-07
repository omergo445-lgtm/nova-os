nova_add_app(
    NAME nova-settings
    URI NovaSettings
    SOURCES
        SettingsBackend.h SettingsBackend.cpp
    QML_FILES
        Main.qml
)
