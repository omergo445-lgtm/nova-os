nova_add_app(
    NAME nova-capture
    URI NovaCapture
    SOURCES
        CaptureBackend.h CaptureBackend.cpp
    QML_FILES
        Main.qml
)
