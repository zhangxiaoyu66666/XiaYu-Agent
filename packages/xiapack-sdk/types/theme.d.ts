export function createXiapackThemeTarget({ identity, initialTheme, styles, windowRef, target }: {
    identity: any;
    initialTheme: any;
    styles?: string | undefined;
    windowRef?: (Window & typeof globalThis) | undefined;
    target?: any;
}): {
    dispose: () => void;
};
export const XIAPACK_FLUENT_CONTROL_STYLES: string;
