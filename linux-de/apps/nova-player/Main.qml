import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import QtQuick.Window
import QtMultimedia
import Nova.Core
import NovaPlayer

Window {
    id: win
    visible: true
    width: 900
    height: 560
    title: "Nova Player"
    color: NovaTheme.surface

    property int currentIdx: 0
    readonly property string activeFile: (mpris.playlist.length > 0 && currentIdx >= 0 && currentIdx < mpris.playlist.length)
                                         ? mpris.playlist[currentIdx] : ""

    MprisPublisher {
        id: mpris
        title: win.activeFile ? win.activeFile.split("/").pop() : "No media loaded"
        playing: player.playbackState === MediaPlayer.PlayingState
        onPlayPauseRequested: win.togglePlay()
        onNextRequested: win.stepTrack(1)
        onPreviousRequested: win.stepTrack(-1)
    }

    MediaPlayer {
        id: player
        audioOutput: AudioOutput { id: audioOut; volume: 0.85 }
        videoOutput: videoSurface
        source: win.activeFile !== "" ? ("file://" + win.activeFile) : ""
    }

    Component.onCompleted: {
        var args = Qt.application.arguments
        if (args.length > 1 && !args[1].startsWith("-")) {
            mpris.addFile(args[1])
            currentIdx = 0
            player.play()
        }
    }

    function togglePlay() {
        if (player.playbackState === MediaPlayer.PlayingState) player.pause()
        else if (win.activeFile !== "") player.play()
    }

    function stepTrack(delta) {
        if (mpris.playlist.length === 0) return
        currentIdx = (currentIdx + delta + mpris.playlist.length) % mpris.playlist.length
        player.play()
    }

    function fmtMs(ms) {
        var s = Math.floor(ms / 1000)
        var m = Math.floor(s / 60)
        s = s % 60
        return m + ":" + (s < 10 ? "0" + s : s)
    }

    RowLayout {
        anchors.fill: parent; spacing: 0

        // Playlist Sidebar
        GlassSurface {
            Layout.preferredWidth: 240; Layout.fillHeight: true; Layout.margins: 8; radius: 14
            ColumnLayout {
                anchors.fill: parent; anchors.margins: 10; spacing: 6
                Text { text: "Library (~/Music & ~/Videos)"; color: NovaTheme.ink; font.pixelSize: 13; font.weight: Font.Bold }
                ListView {
                    Layout.fillWidth: true; Layout.fillHeight: true; clip: true; spacing: 4
                    model: mpris.playlist
                    delegate: Rectangle {
                        required property string modelData
                        required property int index
                        width: ListView.view.width; height: 34; radius: 8
                        color: index === win.currentIdx ? NovaTheme.active : NovaTheme.hover
                        Text {
                            anchors.verticalCenter: parent.verticalCenter; anchors.left: parent.left; anchors.right: parent.right; anchors.margins: 8
                            text: modelData.split("/").pop(); color: NovaTheme.ink; font.pixelSize: 12; elide: Text.ElideRight
                        }
                        MouseArea { anchors.fill: parent; onClicked: { win.currentIdx = index; player.play() } }
                    }
                }
                RowLayout {
                    Layout.fillWidth: true
                    TextField {
                        id: openPath
                        Layout.fillWidth: true; placeholderText: "/path/to/media…"
                        placeholderTextColor: NovaTheme.inkMuted; color: NovaTheme.ink; font.pixelSize: 12
                        background: Rectangle { radius: 7; color: NovaTheme.hover }
                        onAccepted: { mpris.addFile(text); win.currentIdx = 0; player.play(); text = "" }
                    }
                }
            }
        }

        // Video / Album Stage + Floating Transport Bar
        ColumnLayout {
            Layout.fillWidth: true; Layout.fillHeight: true; Layout.margins: 8; spacing: 8

            Rectangle {
                Layout.fillWidth: true; Layout.fillHeight: true; radius: 16; color: "#07090e"
                VideoOutput {
                    id: videoSurface
                    anchors.fill: parent
                }
                Text {
                    visible: win.activeFile === ""
                    anchors.centerIn: parent
                    text: "Drop files into ~/Music or ~/Videos, or open any media file from Nova Files"
                    color: NovaTheme.inkMuted; font.pixelSize: 13
                }
            }

            GlassSurface {
                Layout.fillWidth: true; implicitHeight: 74; radius: 16
                ColumnLayout {
                    anchors.fill: parent; anchors.margins: 10; spacing: 4
                    RowLayout {
                        Layout.fillWidth: true
                        Text { text: win.fmtMs(player.position); color: NovaTheme.inkMuted; font.pixelSize: 11 }
                        NovaSlider {
                            Layout.fillWidth: true
                            from: 0; to: Math.max(1, player.duration)
                            value: player.position
                            onMoved: player.position = value
                        }
                        Text { text: win.fmtMs(player.duration); color: NovaTheme.inkMuted; font.pixelSize: 11 }
                    }
                    RowLayout {
                        Layout.fillWidth: true
                        Text { Layout.fillWidth: true; text: mpris.title; color: NovaTheme.ink; font.weight: Font.DemiBold; elide: Text.ElideRight }
                        NovaButton { flat: true; text: "⏮"; onClicked: win.stepTrack(-1) }
                        NovaButton { accent: true; text: mpris.playing ? "❚❚ Pause" : "▶ Play"; onClicked: win.togglePlay() }
                        NovaButton { flat: true; text: "⏭"; onClicked: win.stepTrack(1) }
                    }
                }
            }
        }
    }
}
