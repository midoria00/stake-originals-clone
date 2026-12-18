// Fixed Sorte no Play Premium Esmeralda palette tokens (matching src/styles/tokens.css).
export const BRAND_PALETTE = {
    id: 'sorte-no-play-esmeralda',
    tokens: {
        bgApp: '#080d12', bgHeader: '#0e1720', bgSidebar: '#0e1720', bgMain: '#0B1117',
        surface1: '#14212B', surface2: '#1A2A36', surface3: '#213443', surfaceHover: '#273E4F',
        borderSubtle: 'rgba(157, 177, 194, 0.14)', borderDefault: 'rgba(157, 177, 194, 0.24)', borderStrong: 'rgba(157, 177, 194, 0.42)',
        textPrimary: '#F4F7FA', textSecondary: '#C4D2DE', textMuted: '#9DB1C2', textDisabled: '#778B9C',
        primary: '#35E3A0', primaryHover: '#5CEAB4', primaryActive: '#24C98A', primarySoft: 'rgba(53, 227, 160, 0.12)', onPrimary: '#071A12',
        cyan: '#48C4F8', cyanSoft: 'rgba(72, 196, 248, 0.14)', heroOverlay: '#060a0f', heroAccent: '#5CEAB4',
        accentWarm: '#F4C568', accentWarmHover: '#F8D690', accentOrange: '#F49757',
        success: '#35E3A0', successSoft: 'rgba(53, 227, 160, 0.12)', danger: '#FF7B8A', dangerSoft: 'rgba(255, 123, 138, 0.13)',
        accentBlue: '#48C4F8', accentGreen: '#35E3A0', accentGreenHover: '#24C98A', accentYellow: '#F4C568', accentRed: '#FF7B8A', accentPurple: '#9A8CFF',
    },
}

export function getAntdTheme(darkAlgorithm) {
    const { tokens } = BRAND_PALETTE

    return {
        algorithm: darkAlgorithm,
        token: {
            colorPrimary: tokens.primary,
            colorTextLightSolid: tokens.onPrimary,
            colorBgBase: tokens.bgApp,
            colorBgContainer: tokens.surface1,
            colorBgElevated: tokens.surface2,
            colorBorder: tokens.borderSubtle,
            colorText: tokens.textPrimary,
            colorTextSecondary: tokens.textSecondary,
            colorSuccess: tokens.success,
            colorWarning: tokens.accentWarm,
            colorError: tokens.danger,
            colorInfo: tokens.cyan,
            borderRadius: 10,
            fontFamily: "'Inter Variable', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        },
        components: {
            Button: { primaryColor: tokens.onPrimary, colorPrimaryHover: tokens.primaryHover },
            Input: { colorBgContainer: tokens.surface1, colorBorder: tokens.borderSubtle, activeBorderColor: tokens.primary },
            InputNumber: { colorBgContainer: tokens.surface1, colorBorder: tokens.borderSubtle },
            Tabs: { colorBgContainer: tokens.surface1, itemSelectedColor: tokens.textPrimary, itemColor: tokens.textSecondary },
            Card: { colorBgContainer: tokens.surface1, colorBorderSecondary: tokens.borderSubtle },
            Slider: { colorPrimaryBorderHover: tokens.primaryHover, handleColor: tokens.primary, trackBg: tokens.primary, trackHoverBg: tokens.primaryHover },
            Tooltip: { colorBgSpotlight: tokens.surface2 },
            Drawer: { colorBgElevated: tokens.bgSidebar },
            Modal: { contentBg: tokens.surface1, headerBg: tokens.surface1 },
        },
    }
}
