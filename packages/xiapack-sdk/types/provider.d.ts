export function boundedProviderJson(value: any, maxBytes: any, errorCode: any): any;
export function createXiapackProviderBridge({ identity, call, on }: {
    identity: any;
    call: any;
    on: any;
}): {
    extensions: Readonly<{
        registerProvider: (providerId: any, handler: any) => () => void;
        queryProvider: ({ signal, ...request }: {
            [x: string]: any;
            signal: any;
        }) => any;
    }>;
    dispose(): void;
};
export const XIAPACK_PROVIDER_QUERY: "extensions.queryProvider";
export const XIAPACK_PROVIDER_READY: "provider.ready";
export const XIAPACK_PROVIDER_INVOKE: "provider.invoke";
export const XIAPACK_PROVIDER_CANCEL: "provider.cancel";
export const XIAPACK_PROVIDER_COMPLETE: "provider.complete";
export const XIAPACK_PROVIDER_FAIL: "provider.fail";
export const XIAPACK_PROVIDER_INPUT_BYTES: number;
export const XIAPACK_PROVIDER_OUTPUT_BYTES: number;
