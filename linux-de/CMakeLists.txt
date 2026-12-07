cmake_minimum_required(VERSION 3.24)
project(nova-de VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core Gui Qml Quick QuickControls2 QuickTest Multimedia Svg DBus Concurrent Network Test)
qt_standard_project_setup(REQUIRES 6.5)

# LayerShellQt is required in CI (real Wayland shell surfaces) but optional for local dev builds.
find_package(LayerShellQt QUIET)
if(LayerShellQt_FOUND)
    message(STATUS "LayerShellQt found: shell surfaces will use wlr-layer-shell")
else()
    message(WARNING "LayerShellQt not found: building with frameless-window fallback (dev only)")
endif()

find_library(PAM_LIBRARY pam)
if(NOT PAM_LIBRARY)
    message(WARNING "libpam not found: lock screen password check disabled")
endif()

set(NOVA_VERSION "${PROJECT_VERSION}")
add_compile_definitions(NOVA_DE_VERSION="${NOVA_VERSION}")

include(cmake/NovaApp.cmake)
enable_testing()

add_subdirectory(libs/novacore)
add_subdirectory(shell)
add_subdirectory(apps/nova-files)
add_subdirectory(apps/nova-welcome)
add_subdirectory(apps/nova-ext-studio)
add_subdirectory(apps/nova-store)
add_subdirectory(apps/nova-settings)
add_subdirectory(apps/nova-photos)
add_subdirectory(apps/nova-player)
add_subdirectory(apps/nova-capture)
add_subdirectory(tests)

# ---- data & session ----
install(DIRECTORY data/wallpapers/ DESTINATION share/nova-de/wallpapers)
install(DIRECTORY data/extensions/ DESTINATION share/nova-de/extensions)
install(FILES data/apps-catalog.json DESTINATION share/nova-de)
install(FILES session/nova-de.desktop DESTINATION share/wayland-sessions)
install(PROGRAMS session/nova-session DESTINATION bin)
install(DIRECTORY session/labwc/ DESTINATION share/nova-de/labwc)
install(FILES session/pam/nova-lock DESTINATION /etc/pam.d)
install(DIRECTORY data/applications/ DESTINATION share/applications)
install(DIRECTORY data/presets/ DESTINATION share/nova-de/presets)
