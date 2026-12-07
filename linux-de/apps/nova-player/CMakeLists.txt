nova_add_app(
    NAME nova-player
    URI NovaPlayer
    SOURCES
        MprisPublisher.h MprisPublisher.cpp
    QML_FILES
        Main.qml
    LIBS
        Qt6::Multimedia
)
