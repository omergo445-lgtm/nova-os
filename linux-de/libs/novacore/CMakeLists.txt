qt_add_library(novacore STATIC)
qt_add_qml_module(novacore
    URI Nova.Core
    VERSION 1.0
    SOURCES
        NovaTheme.h NovaTheme.cpp
        SystemBridge.h SystemBridge.cpp
        DesktopEntryModel.h DesktopEntryModel.cpp
        MathEval.h MathEval.cpp
        FileSearch.h FileSearch.cpp
        ExtensionManager.h ExtensionManager.cpp
        LayerSurface.h LayerSurface.cpp
        MprisBridge.h MprisBridge.cpp
        ThemeIconProvider.h ThemeIconProvider.cpp
    QML_FILES
        GlassSurface.qml
        NovaButton.qml
        NovaSlider.qml
        NovaSwitch.qml
        ThemedIcon.qml
        ExtensionSlot.qml
)

target_include_directories(novacore PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_link_libraries(novacore PUBLIC
    Qt6::Core Qt6::Gui Qt6::Qml Qt6::Quick Qt6::QuickControls2 Qt6::DBus Qt6::Concurrent)

if(LayerShellQt_FOUND)
    target_link_libraries(novacore PUBLIC LayerShellQt::Interface)
    target_compile_definitions(novacore PUBLIC NOVA_HAVE_LAYERSHELL)
endif()
