import { ConfigProvider, Drawer, Modal, theme } from 'antd'
import { useThemeSettings } from '../context/ThemeContext'
import { getAntdTheme } from '../theme/palettes'

function OverlayTheme({ children }) {
    const { palette } = useThemeSettings()
    return <ConfigProvider theme={getAntdTheme(palette, theme.darkAlgorithm)}>{children}</ConfigProvider>
}

export function ThemedDrawer(props) {
    return <OverlayTheme><Drawer {...props} /></OverlayTheme>
}

export function ThemedModal(props) {
    return <OverlayTheme><Modal {...props} /></OverlayTheme>
}

export function confirmWithTheme(palette, options) {
    ConfigProvider.config({
        holderRender: (children) => <ConfigProvider theme={getAntdTheme(palette, theme.darkAlgorithm)}>{children}</ConfigProvider>,
    })
    return Modal.confirm(options)
}
