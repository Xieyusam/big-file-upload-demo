import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ProgressBar from '../src/components/ProgressBar.vue'
import { UploadStatus } from '../src/types'

describe('ProgressBar', () => {
  it('renders progress percentage', () => {
    const wrapper = mount(ProgressBar, {
      props: {
        progress: 50,
        status: UploadStatus.UPLOADING,
      }
    })
    expect(wrapper.text()).toContain('50%')
  })

  it('shows correct status text for uploading', () => {
    const wrapper = mount(ProgressBar, {
      props: {
        progress: 30,
        status: UploadStatus.UPLOADING,
      }
    })
    expect(wrapper.text()).toContain('上传中')
  })

  it('shows correct status text for success', () => {
    const wrapper = mount(ProgressBar, {
      props: {
        progress: 100,
        status: UploadStatus.SUCCESS,
      }
    })
    expect(wrapper.text()).toContain('已完成')
  })

  it('shows correct status text for paused', () => {
    const wrapper = mount(ProgressBar, {
      props: {
        progress: 50,
        status: UploadStatus.PAUSED,
      }
    })
    expect(wrapper.text()).toContain('已暂停')
  })

  it('shows correct status text for error', () => {
    const wrapper = mount(ProgressBar, {
      props: {
        progress: 30,
        status: UploadStatus.ERROR,
      }
    })
    expect(wrapper.text()).toContain('上传失败')
  })

  it('displays speed when provided', () => {
    const wrapper = mount(ProgressBar, {
      props: {
        progress: 50,
        status: UploadStatus.UPLOADING,
        speed: 5 * 1024 * 1024, // 5 MB/s
      }
    })
    expect(wrapper.text()).toContain('5.00 MB/s')
  })
})