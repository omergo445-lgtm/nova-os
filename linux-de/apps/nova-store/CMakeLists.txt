nova_add_app(
    NAME nova-store
    URI NovaStore
    SOURCES
        StoreBackend.h StoreBackend.cpp
    QML_FILES
        Main.qml
)
