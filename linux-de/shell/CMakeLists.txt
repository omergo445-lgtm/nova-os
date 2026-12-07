qt_add_executable(nova-shell main.cpp)

qt_add_qml_module(nova-shell
    URI NovaShell
    VERSION 1.0
    SOURCES
        NotificationServer.h NotificationServer.cpp
        ShellService.h ShellService.cpp
        PamAuth.h PamAuth.cpp
    QML_FILES
        Main.qml
        WallpaperWindow.qml
        TopPanel.qml
        DockPanel.qml
        ControlCenter.qml
        Spotlight.qml
        NotificationDrawer.qml
        LockOverlay.qml
    NO_RESOURCE_TARGET_PATH
)

target_include_directories(nova-shell PRIVATE "${CMAKE_SOURCE_DIR}/libs/novacore")
target_link_libraries(nova-shell PRIVATE
    Qt6::Core Qt6::Gui Qt6::Qml Qt6::Quick Qt6::QuickControls2 Qt6::DBus Qt6::Concurrent
    novacore novacoreplugin)

if(PAM_LIBRARY)
    target_link_libraries(nova-shell PRIVATE ${PAM_LIBRARY})
    target_compile_definitions(nova-shell PRIVATE NOVA_HAVE_PAM)
endif()

install(TARGETS nova-shell RUNTIME DESTINATION bin)

add_test(NAME smoke_nova-shell COMMAND nova-shell)
set_tests_properties(smoke_nova-shell PROPERTIES
    ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_BACKEND=software;NOVA_SMOKE=1;XDG_CONFIG_HOME=${CMAKE_CURRENT_BINARY_DIR}/smoke-cfg;NOVA_DATA_DIR=${CMAKE_SOURCE_DIR}/data"
    TIMEOUT 40)
