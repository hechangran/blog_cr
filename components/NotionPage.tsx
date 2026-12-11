import cs from 'classnames'
import dynamic from 'next/dynamic'
import Image from 'next/legacy/image'
import Link from 'next/link'
import { useRouter } from 'next/router'
import {
  type EmbedBlock,
  type ExtendedRecordMap,
  type PageBlock,
  type VideoBlock
} from 'notion-types'
import {
  formatDate,
  getBlockTitle,
  getBlockValue,
  getPageProperty,
  getTextContent
} from 'notion-utils'
import * as React from 'react'
import BodyClassName from 'react-body-classname'
import {
  type NotionComponents,
  NotionRenderer,
  Text,
  useNotionContext
} from 'react-notion-x'
import { EmbeddedTweet, TweetNotFound, TweetSkeleton } from 'react-tweet'
import { useSearchParam } from 'react-use'

import type * as types from '@/lib/types'
import * as config from '@/lib/config'
import { mapImageUrl } from '@/lib/map-image-url'
import { getCanonicalPageUrl, mapPageUrl } from '@/lib/map-page-url'
import { prepareAcademicHome } from '@/lib/prepare-academic-home'
import { searchNotion } from '@/lib/search-notion'
import { useDarkMode } from '@/lib/use-dark-mode'

import { Footer } from './Footer'
// import { GitHubShareButton } from './GitHubShareButton'
import { Loading } from './Loading'
import { NotionPageHeader } from './NotionPageHeader'
import { Page404 } from './Page404'
import { PageAside } from './PageAside'
import { PageHead } from './PageHead'
import styles from './styles.module.css'

// -----------------------------------------------------------------------------
// dynamic imports for optional components
// -----------------------------------------------------------------------------

const Code = dynamic(() =>
  import('react-notion-x/third-party/code').then(async (m) => {
    // add / remove any prism syntaxes here
    await Promise.allSettled([
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-markup-templating.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-markup.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-bash.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-c.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-cpp.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-csharp.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-docker.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-java.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-js-templates.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-coffeescript.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-diff.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-git.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-go.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-graphql.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-handlebars.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-less.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-makefile.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-markdown.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-objectivec.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-ocaml.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-python.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-reason.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-rust.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-sass.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-scss.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-solidity.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-sql.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-stylus.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-swift.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-wasm.js'),
      // @ts-expect-error Ignore prisma types
      import('prismjs/components/prism-yaml.js')
    ])
    return m.Code
  })
)

const Collection = dynamic(() =>
  import('./NotionCollection').then((m) => m.NotionCollection)
)
const Equation = dynamic(() =>
  import('react-notion-x/third-party/equation').then((m) => m.Equation)
)
const Pdf = dynamic(
  () => import('react-notion-x/third-party/pdf').then((m) => m.Pdf),
  {
    ssr: false
  }
)
const Modal = dynamic(
  () =>
    import('react-notion-x/third-party/modal').then((m) => {
      m.Modal.setAppElement('.notion-viewport')
      return m.Modal
    }),
  {
    ssr: false
  }
)

function Tweet({ id }: { id: string }) {
  const { recordMap } = useNotionContext()
  const tweet = (recordMap as types.ExtendedTweetRecordMap)?.tweets?.[id]

  return (
    <React.Suspense fallback={<TweetSkeleton />}>
      {tweet ? <EmbeddedTweet tweet={tweet} /> : <TweetNotFound />}
    </React.Suspense>
  )
}

const propertyLastEditedTimeValue = (
  { block, pageHeader }: any,
  defaultFn: () => React.ReactNode
) => {
  if (pageHeader && block?.last_edited_time) {
    return `Last updated ${formatDate(block?.last_edited_time, {
      month: 'long'
    })}`
  }

  return defaultFn()
}

const propertyDateValue = (
  { data, schema, pageHeader }: any,
  defaultFn: () => React.ReactNode
) => {
  if (pageHeader && schema?.name?.toLowerCase() === 'published') {
    const publishDate = data?.[0]?.[1]?.[0]?.[1]?.start_date

    if (publishDate) {
      return `${formatDate(publishDate, {
        month: 'long'
      })}`
    }
  }

  return defaultFn()
}

const propertyTextValue = (
  { schema, pageHeader }: any,
  defaultFn: () => React.ReactNode
) => {
  if (pageHeader && schema?.name?.toLowerCase() === 'author') {
    return <b>{defaultFn()}</b>
  }

  return defaultFn()
}

const notionRendererComponents: Partial<NotionComponents> = {
  nextLegacyImage: Image,
  nextLink: Link,
  Code,
  Collection,
  Equation,
  Pdf,
  Modal,
  Tweet,
  Header: NotionPageHeader,
  propertyLastEditedTimeValue,
  propertyTextValue,
  propertyDateValue
}

function homepageVideoPoster(block: VideoBlock) {
  const filename = block.properties?.source?.[0]?.[0] || ''
  if (/manipulator_four_panel/i.test(filename)) return '/video-previews/manipulator.webp'
  if (/gimbal_disturbance_rejection/i.test(filename)) return '/video-previews/gimbal.webp'
  const posters: Record<string, string> = {
    '4321c6caa59f80c9bc54ef153f212280': '/video-previews/manipulator.webp',
    '4321c6caa59f80e0812bc4271a556baf': '/video-previews/gimbal.webp'
  }
  return posters[block.id.replaceAll('-', '')]
}

// Keep the video URL out of the HTML until it is near the viewport.
function HomepageVideo({
  block,
  blockId
}: {
  block: VideoBlock
  blockId: string
}) {
  const { recordMap } = useNotionContext()
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const [hasLoaded, setHasLoaded] = React.useState(false)
  const [isNearViewport, setIsNearViewport] = React.useState(false)
  const [aspectRatio, setAspectRatio] = React.useState(
    block.format?.block_aspect_ratio
      ? 1 / block.format.block_aspect_ratio
      : 1440 / 1000
  )
  const source =
    recordMap.signed_urls?.[block.id] || block.properties?.source?.[0]?.[0]
  const caption = block.properties?.caption

  React.useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.defaultMuted = true
    video.muted = true

    if (typeof IntersectionObserver === 'undefined') {
      setHasLoaded(true)
      setIsNearViewport(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isNear = !!entry?.isIntersecting
        setIsNearViewport(isNear)
        if (isNear) setHasLoaded(true)
      },
      { rootMargin: '200px 0px', threshold: 0 }
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    const video = videoRef.current
    if (!video || !hasLoaded) return

    const updatePlayback = () => {
      if (isNearViewport && !document.hidden) {
        void video.play().catch(() => {
          // Native controls remain available if the browser blocks autoplay.
        })
      } else {
        video.pause()
      }
    }

    updatePlayback()
    document.addEventListener('visibilitychange', updatePlayback)
    return () => {
      document.removeEventListener('visibilitychange', updatePlayback)
      video.pause()
    }
  }, [hasLoaded, isNearViewport, source])

  return (
    <figure
      className={cs(
        'notion-asset-wrapper',
        'notion-asset-wrapper-video',
        block.format?.block_full_width && 'notion-asset-wrapper-full',
        blockId
      )}
    >
      <div style={{ width: '100%' }}>
        <video
          ref={videoRef}
          poster={homepageVideoPoster(block)}
          src={hasLoaded ? source : undefined}
          preload={hasLoaded ? 'metadata' : 'none'}
          muted
          loop
          playsInline
          controls
          controlsList="nodownload"
          aria-label={getTextContent(caption) || 'Research simulation video'}
          style={{ display: 'block', width: '100%', aspectRatio }}
          onLoadedMetadata={(event) => {
            const video = event.currentTarget
            if (video.videoWidth && video.videoHeight) {
              setAspectRatio(video.videoWidth / video.videoHeight)
            }
          }}
        />
      </div>
      {caption && (
        <figcaption className='notion-asset-caption'>
          <Text value={caption} block={block} />
        </figcaption>
      )}
    </figure>
  )
}

function useHomepageVideos(
  recordMap: ExtendedRecordMap | undefined,
  enabled: boolean
) {
  // Outside NotionRenderer, this is the normal renderer for other embeds.
  const { components: defaultComponents } = useNotionContext()
  const DefaultEmbed = defaultComponents.Embed

  return React.useMemo(() => {
    if (!enabled || !recordMap) {
      return { recordMap, components: notionRendererComponents }
    }

    const blocks = { ...recordMap.block }
    const videos = new Map<string, VideoBlock>()
    for (const [id, record] of Object.entries(recordMap.block)) {
      const block = getBlockValue(record)
      if (block?.type !== 'video') continue
      const source =
        block.properties?.source?.[0]?.[0] || recordMap.signed_urls?.[id] || ''
      // Leave hosted players such as YouTube and Vimeo to Notion's renderer.
      if (
        !homepageVideoPoster(block) &&
        !/\.(?:mp4|m4v|webm|ogv|ogg|mov)(?:[?#]|$)/i.test(source)
      ) continue

      videos.set(block.id, block)
      // react-notion-x exposes an Embed override but no native Video override.
      // Adapt only this render copy; keep the original records and captions.
      blocks[id] = { role: 'reader', value: { ...block, type: 'embed' } }
    }

    function HomepageEmbed(props: { block: EmbedBlock; blockId: string }) {
      const video = videos.get(props.block.id)
      return video ? (
        <HomepageVideo block={video} blockId={props.blockId} />
      ) : (
        <DefaultEmbed {...props} />
      )
    }

    return {
      recordMap: { ...recordMap, block: blocks },
      components: { ...notionRendererComponents, Embed: HomepageEmbed }
    }
  }, [recordMap, enabled, DefaultEmbed])
}

export function NotionPage({
  site,
  recordMap,
  error,
  pageId
}: types.PageProps) {
  const router = useRouter()
  const lite = useSearchParam('lite')

  // lite mode is for oembed
  const isLiteMode = lite === 'true'

  const { isDarkMode } = useDarkMode()

  const siteMapPageUrl = React.useMemo(() => {
    const params: any = {}
    if (lite) params.lite = lite

    const searchParams = new URLSearchParams(params)
    return site ? mapPageUrl(site, recordMap!, searchParams) : undefined
  }, [site, recordMap, lite])

  const isAcademicHome =
    pageId?.replaceAll('-', '') === site?.rootNotionPageId?.replaceAll('-', '')
  const displayRecordMap = React.useMemo(
    () =>
      isAcademicHome && recordMap && site
        ? prepareAcademicHome(recordMap, site.rootNotionPageId)
        : recordMap,
    [isAcademicHome, recordMap, site]
  )

  const videoRendering = useHomepageVideos(displayRecordMap, isAcademicHome)

  const keys = Object.keys(recordMap?.block || {})
  const block = getBlockValue(recordMap?.block?.[keys[0]!])

  // const isRootPage =
  //   parsePageId(block?.id) === parsePageId(site?.rootNotionPageId)
  const isBlogPost =
    block?.type === 'page' && block?.parent_table === 'collection'

  const showTableOfContents = !!isBlogPost
  const minTableOfContentsItems = 3

  const pageAside = React.useMemo(
    () => (
      <PageAside
        block={block!}
        recordMap={recordMap!}
        isBlogPost={isBlogPost}
      />
    ),
    [block, recordMap, isBlogPost]
  )

  if (router.isFallback) {
    return <Loading />
  }

  if (error || !site || !block || !recordMap) {
    return <Page404 site={site} pageId={pageId} error={error} />
  }

  const title = getBlockTitle(block, recordMap) || site.name

  console.log('notion page', {
    isDev: config.isDev,
    title,
    pageId,
    rootNotionPageId: site.rootNotionPageId,
    recordMap
  })

  if (!config.isServer) {
    // add important objects to the window global for easy debugging
    const g = window as any
    g.pageId = pageId
    g.recordMap = recordMap
    g.block = block
  }

  const canonicalPageUrl = config.isDev
    ? undefined
    : getCanonicalPageUrl(site, recordMap)(pageId)

  const socialImage = mapImageUrl(
    getPageProperty<string>('Social Image', block, recordMap) ||
      (block as PageBlock).format?.page_cover ||
      config.defaultPageCover,
    block
  )

  const socialDescription =
    getPageProperty<string>('Description', block, recordMap) ||
    config.description

  return (
    <>
      <PageHead
        pageId={pageId}
        site={site}
        title={title}
        description={socialDescription}
        image={socialImage}
        url={canonicalPageUrl}
        isBlogPost={isBlogPost}
      />

      {isLiteMode && <BodyClassName className='notion-lite' />}
      {isDarkMode && <BodyClassName className='dark-mode' />}

      <NotionRenderer
        bodyClassName={cs(
          styles.notion,
          isAcademicHome && 'index-page academic-home'
        )}
        darkMode={isDarkMode}
        components={videoRendering.components}
        recordMap={videoRendering.recordMap!}
        rootPageId={site.rootNotionPageId}
        rootDomain={site.domain}
        fullPage={!isLiteMode}
        previewImages={!!recordMap.preview_images}
        showCollectionViewDropdown={false}
        showTableOfContents={showTableOfContents}
        minTableOfContentsItems={minTableOfContentsItems}
        defaultPageIcon={config.defaultPageIcon}
        defaultPageCover={config.defaultPageCover}
        defaultPageCoverPosition={config.defaultPageCoverPosition}
        mapPageUrl={siteMapPageUrl}
        mapImageUrl={mapImageUrl}
        searchNotion={config.isSearchEnabled ? searchNotion : undefined}
        pageAside={pageAside}
        footer={<Footer />}
      />

      {/* <GitHubShareButton /> */}
    </>
  )
}
