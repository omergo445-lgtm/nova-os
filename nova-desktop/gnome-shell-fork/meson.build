project('nova-desktop-shell',
  version: '27.0.0',
  meson_version: '>= 0.60.0',
)

datadir = get_option('datadir')
bindir = get_option('bindir')

nova_shell_dir = join_paths(datadir, 'nova-desktop', 'gnome-shell')

# Session files
install_data(
  '../session/nova-desktop.desktop',
  install_dir: join_paths(datadir, 'wayland-sessions'),
)

install_data(
  '../session/nova-desktop.session',
  install_dir: join_paths(datadir, 'gnome-session', 'sessions'),
)

install_data(
  '../session/nova-desktop-session',
  install_dir: bindir,
  install_mode: 'rwxr-xr-x',
)

install_data(
  '../session/org.nova.desktop.gschema.xml',
  install_dir: join_paths(datadir, 'glib-2.0', 'schemas'),
)

# Custom nova session mode (isolated datadir + system modes dir for --list-modes)
install_data(
  'modes/nova.json',
  install_dir: join_paths(nova_shell_dir, 'modes'),
)

install_data(
  'modes/nova.json',
  install_dir: join_paths(datadir, 'gnome-shell', 'modes'),
)

# Forked GNOME Shell JS/UI modules
install_subdir(
  'js/ui',
  install_dir: join_paths(nova_shell_dir, 'js'),
)

# Liquid Glass theme stylesheets
install_subdir(
  'data/theme',
  install_dir: nova_shell_dir,
)

# Compile GSettings schemas on non-DESTDIR installs
meson.add_install_script(
  'sh', '-c',
  'if [ -z "$DESTDIR" ]; then glib-compile-schemas "$MESON_INSTALL_PREFIX/' + join_paths(datadir, 'glib-2.0', 'schemas') + '"; fi'
)
