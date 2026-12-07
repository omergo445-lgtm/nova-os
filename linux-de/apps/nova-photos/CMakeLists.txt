nova_add_app(
    NAME nova-photos
    URI NovaPhotos
    SOURCES
        PhotosBackend.h PhotosBackend.cpp
    QML_FILES
        Main.qml
    LIBS
        Qt6::Svg
)
