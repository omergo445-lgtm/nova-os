nova_add_app(
    NAME nova-files
    URI NovaFiles
    SOURCES
        FileEngine.h FileEngine.cpp
    QML_FILES
        Main.qml
        ExplorerPane.qml
)
