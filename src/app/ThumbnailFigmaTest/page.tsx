/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { Button } from '@/components/ui/button'

const imgIlloBottomRight = '/figma/thumbnail/91e34cacf3c8c7ef.svg'
const imgIlloTopLeft = '/figma/thumbnail/f4020b8db29dcef0.svg'
const imgCursorBlue = '/figma/thumbnail/35de88fc526a21cc.svg'
const imgCursorOrange = '/figma/thumbnail/38e9d24008e4b131.svg'
const imgCursorPurple = '/figma/thumbnail/3f5689f99e546a8d.svg'

export default function ThumbnailFigmaTest() {
    return (
        <main className="min-h-screen bg-[#f5f5f5] flex flex-col items-center justify-center p-6 gap-4">
            <div className="w-full max-w-[1200px] flex items-center justify-between">
                <Button asChild variant="outline" size="sm">
                    <Link href="/login">← Quay lại đăng nhập</Link>
                </Button>
                <span className="text-xs text-muted-foreground">
                    ThumbnailFigmaTest (1200 × 720)
                </span>
            </div>

            <div className="w-full max-w-[1200px] overflow-x-auto shadow-lg rounded-sm border border-neutral-200 bg-white">
                <div
                    className="bg-white relative w-[1200px] h-[720px] overflow-hidden shrink-0"
                    data-node-id="4368:321039"
                    data-name="Thumbnail"
                >
                    {/* Bottom-right coral bezier illustration */}
                    <div
                        className="absolute flex h-[180.161px] items-center justify-center left-[752.5px] top-[567px] w-[718.001px]"
                        data-node-id="4368:321040"
                    >
                        <div className="-scale-y-100 flex-none">
                            <div
                                className="h-[180.161px] relative w-[718.001px]"
                                data-name="Illo"
                            >
                                <div className="absolute inset-[-13.33%_-3.34%_-13.32%_-3.34%]">
                                    <img
                                        alt=""
                                        className="block max-w-none size-full"
                                        src={imgIlloBottomRight}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Top-left blue bezier illustration */}
                    <div
                        className="absolute h-[81.5px] left-[-291.75px] top-[60.25px] w-[713.5px]"
                        data-node-id="4368:321046"
                        data-name="Illo"
                    >
                        <div className="absolute inset-[-19.63%_-2.27%_-27.53%_-3.36%]">
                            <img
                                alt=""
                                className="block max-w-none size-full"
                                src={imgIlloTopLeft}
                            />
                        </div>
                    </div>

                    {/* Bottom-left blue cursor label */}
                    <div
                        className="absolute bg-[#5551ff] border-4 border-black border-solid flex flex-col h-[62.5px] items-start left-[265.25px] pb-[7.5px] pt-[10px] px-[25px] top-[568.25px] w-[136px]"
                        data-node-id="4368:321056"
                        data-name="Cursor Labels"
                    >
                        <div
                            className="absolute flex h-[54.75px] items-center justify-center right-[-34.25px] top-[-50.25px] w-[46.5px]"
                            data-node-id="4368:321057"
                        >
                            <div className="-scale-y-100 flex-none rotate-180">
                                <div
                                    className="h-[54.75px] relative w-[46.5px]"
                                    data-name="Cursor"
                                >
                                    <div className="absolute inset-[-0.42%_0_-0.41%_0]">
                                        <img
                                            alt=""
                                            className="block max-w-none size-full"
                                            src={imgCursorBlue}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Top-center orange cursor label */}
                    <div
                        className="absolute bg-[#f24e1e] border-4 border-black border-solid flex flex-col h-[62.5px] items-start left-[547px] pb-[7.5px] pt-[10px] px-[25px] top-[50.75px] w-[136.25px]"
                        data-node-id="4368:321059"
                        data-name="Cursor Labels"
                    >
                        <div
                            className="absolute flex h-[54.75px] items-center justify-center left-[-35.25px] top-[48.5px] w-[46.5px]"
                            data-node-id="4368:321060"
                        >
                            <div className="-scale-y-100 flex-none">
                                <div
                                    className="h-[54.75px] relative w-[46.5px]"
                                    data-name="Cursor"
                                >
                                    <div className="absolute inset-[-0.42%_0_-0.41%_0]">
                                        <img
                                            alt=""
                                            className="block max-w-none size-full"
                                            src={imgCursorOrange}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Headline drop shadow */}
                    <div
                        className="-translate-y-1/2 absolute bg-black h-[184px] left-[72px] top-[calc(50%+24px)] w-[859px]"
                        data-node-id="50:80"
                        data-name="Shadow"
                    />

                    {/* Bounding Headline */}
                    <div
                        className="-translate-y-1/2 absolute bg-[#ffc700] border-4 border-black border-solid flex gap-[10px] items-center justify-center left-[48px] h-[184px] w-[859px] px-[32px] top-1/2"
                        data-node-id="50:81"
                        data-name="Bounding Headline"
                    >
                        <div
                            className="absolute bg-white border-4 border-black border-solid bottom-[-12px] right-[-13px] size-[22px]"
                            data-node-id="50:82"
                            data-name="corner"
                        />
                        <div
                            className="absolute bg-white border-4 border-black border-solid bottom-[-13px] left-[-13px] size-[22px]"
                            data-node-id="50:83"
                            data-name="corner"
                        />
                        <div
                            className="absolute bg-white border-4 border-black border-solid right-[-13px] size-[22px] top-[-13px]"
                            data-node-id="50:84"
                            data-name="corner"
                        />
                        <div
                            className="absolute bg-white border-4 border-black border-solid left-[-13px] size-[22px] top-[-13px]"
                            data-node-id="50:85"
                            data-name="corner"
                        />
                        <h1
                            className="font-bold leading-none not-italic relative shrink-0 text-[124px] text-black text-center tracking-[-3.96px] whitespace-nowrap select-none"
                            data-node-id="50:86"
                        >
                            Figma basics
                        </h1>
                    </div>

                    {/* Right purple cursor label */}
                    <div
                        className="absolute bg-[#a259ff] border-4 border-black border-solid flex flex-col h-[62.5px] items-start left-[1014.5px] pb-[7.5px] pt-[10px] px-[25px] top-[373.5px] w-[136.25px]"
                        data-node-id="4368:321069"
                        data-name="Cursor Labels"
                    >
                        <div
                            className="absolute h-[54.75px] left-[-37.75px] top-[-50.25px] w-[46.5px]"
                            data-node-id="I4368:321069;761:1339"
                            data-name="Cursor"
                        >
                            <div className="absolute inset-[-0.42%_0_-0.41%_0]">
                                <img
                                    alt=""
                                    className="block max-w-none size-full"
                                    src={imgCursorPurple}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    )
}
