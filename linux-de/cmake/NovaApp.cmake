# nova_add_app(NAME <target> URI <qml-uri> QML_FILES <...> [SOURCES <...>] [MAIN <custom main.cpp>] [LIBS <...>])
#
# Every NOVA app is a zero-GTK QtQuick executable linking the shared libnovacore static module.
function(nova_add_app)
    cmake_parse_arguments(A "" "NAME;URI;MAIN" "QML_FILES;SOURCES;LIBS;RESOURCES" ${ARGN})

    if(A_MAIN)
        set(_main "${A_MAIN}")
    else()
        set(APP_NAME "${A_NAME}")
        set(APP_URI "${A_URI}")
        set(_main "${CMAKE_CURRENT_BINARY_DIR}/${A_NAME}_main.cpp")
        configure_file("${CMAKE_SOURCE_DIR}/cmake/app_main.cpp.in" "${_main}" @ONLY)
    endif()

    qt_add_executable(${A_NAME} ${_main})
    qt_add_qml_module(${A_NAME}
        URI ${A_URI}
        VERSION 1.0
        QML_FILES ${A_QML_FILES}
        SOURCES ${A_SOURCES}
        RESOURCES ${A_RESOURCES}
        NO_RESOURCE_TARGET_PATH
    )
    target_include_directories(${A_NAME} PRIVATE "${CMAKE_SOURCE_DIR}/libs/novacore")
    target_link_libraries(${A_NAME} PRIVATE
        Qt6::Core Qt6::Gui Qt6::Qml Qt6::Quick Qt6::QuickControls2 Qt6::DBus Qt6::Concurrent
        novacore novacoreplugin ${A_LIBS})
    install(TARGETS ${A_NAME} RUNTIME DESTINATION bin)

    # offscreen smoke test: the app must load every QML file and exit cleanly
    add_test(NAME smoke_${A_NAME} COMMAND ${A_NAME})
    set_tests_properties(smoke_${A_NAME} PROPERTIES
        ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_BACKEND=software;NOVA_SMOKE=1;XDG_CONFIG_HOME=${CMAKE_CURRENT_BINARY_DIR}/smoke-cfg;NOVA_DATA_DIR=${CMAKE_SOURCE_DIR}/data"
        TIMEOUT 40)
endfunction()
