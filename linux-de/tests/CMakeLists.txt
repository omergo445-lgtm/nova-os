# 1. Core Library Unit Tests (Theme, Scrim Solver, Lite-GPU, /proc Parsers, .desktop, MathEval)
qt_add_executable(tst_novacore tst_novacore.cpp)
target_include_directories(tst_novacore PRIVATE "${CMAKE_SOURCE_DIR}/libs/novacore")
target_link_libraries(tst_novacore PRIVATE Qt6::Core Qt6::Gui Qt6::Test novacore)
add_test(NAME tst_novacore COMMAND tst_novacore)
set_tests_properties(tst_novacore PROPERTIES ENVIRONMENT "QT_QPA_PLATFORM=offscreen")

# 2. Nova Files FileEngine Unit Tests (CRUD, Freedesktop Trash+Restore, Ctrl+Z Undo/Redo, Batch Rename, SHA-256)
qt_add_executable(tst_fileengine
    tst_fileengine.cpp
    "${CMAKE_SOURCE_DIR}/apps/nova-files/FileEngine.h"
    "${CMAKE_SOURCE_DIR}/apps/nova-files/FileEngine.cpp"
)
target_include_directories(tst_fileengine PRIVATE
    "${CMAKE_SOURCE_DIR}/libs/novacore"
    "${CMAKE_SOURCE_DIR}/apps/nova-files"
)
target_link_libraries(tst_fileengine PRIVATE Qt6::Core Qt6::Gui Qt6::Test novacore)
add_test(NAME tst_fileengine COMMAND tst_fileengine)
set_tests_properties(tst_fileengine PROPERTIES ENVIRONMENT "QT_QPA_PLATFORM=offscreen")

# 3. Crash-Isolated Extension Host Sandbox Test (Valid QML + Broken QML Error Trap)
qt_add_executable(tst_extensionhost tst_extensionhost.cpp)
target_include_directories(tst_extensionhost PRIVATE "${CMAKE_SOURCE_DIR}/libs/novacore")
target_link_libraries(tst_extensionhost PRIVATE Qt6::Core Qt6::Gui Qt6::Qml Qt6::Quick Qt6::Test novacore novacoreplugin)
add_test(NAME tst_extensionhost COMMAND tst_extensionhost)
set_tests_properties(tst_extensionhost PROPERTIES
    ENVIRONMENT "QT_QPA_PLATFORM=offscreen;QT_QUICK_BACKEND=software;NOVA_DATA_DIR=${CMAKE_SOURCE_DIR}/data")
