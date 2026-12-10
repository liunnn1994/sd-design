<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { defineComponent } from 'vue';

  import { Badge, TableV2 } from '@sdata/web-vue';

  const reports = [
    {
      title: '移动端结算失败',
      summary: '优惠券和积分同时使用时无法提交订单',
      owner: '李明',
      status: '处理中',
      next: '复现组合优惠后核对订单校验结果。',
    },
    {
      title: '补开发票',
      summary: '',
      owner: '王芳',
      status: '待处理',
      next: '联系客户确认发票抬头和税号。',
    },
    {
      title: '导出对账单漏行',
      summary: '日期范围跨月时，导出缺少最后一天的交易',
      owner: '陈雨',
      status: '待复核',
      next: '按两个自然月分别导出，与财务流水核对。',
    },
    {
      title: '重置账号密码',
      summary: '',
      owner: '张晓',
      status: '已解决',
      next: '用户已确认可以重新登录。',
    },
    {
      title: '部分地区运费异常',
      summary: '同一城市的两个配送区域计算结果不同',
      owner: '周敏',
      status: '处理中',
      next: '核对配送区划和最新运费模板。',
    },
    {
      title: '修改收货地址',
      summary: '',
      owner: '李明',
      status: '待处理',
      next: '确认包裹是否已出库。',
    },
    {
      title: '退款状态未更新',
      summary: '支付平台已退款，订单仍显示审核中',
      owner: '王芳',
      status: '待复核',
      next: '用退款单号查询异步回调，补写处理结果。',
    },
    {
      title: '订阅续费提醒',
      summary: '',
      owner: '陈雨',
      status: '已解决',
      next: '已更新通知邮箱，下一期将自动发送。',
    },
  ];
  const data = Array.from({ length: 200 }, (_, index) => ({
    id: index + 1,
    ...reports[index % reports.length]!,
  }));
  const ticketStatuses: Record<string, 'processing' | 'normal' | 'warning' | 'success'> = {
    处理中: 'processing',
    待处理: 'normal',
    待复核: 'warning',
    已解决: 'success',
  };
  const columns: TableV2Column<(typeof data)[number]>[] = [
    {
      accessorKey: 'title',
      header: '客服工单',
      minSize: 160,
      cell: ({ row }) => (
        <div class="sd:min-w-0 sd:whitespace-normal">
          <div class="sd:font-medium">{row.original.title}</div>
          {row.original.summary && <div class="sd:text-sm">{row.original.summary}</div>}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: '状态',
      size: 92,
      cell: ({ row }) => (
        <Badge status={ticketStatuses[row.original.status]} text={row.original.status} />
      ),
    },
  ];
  const Body = defineComponent((_, { slots }) => () => (
    <tbody data-custom-body="">{slots.default?.()}</tbody>
  ));
  const virtualListProps = { height: 328, estimatedSize: 52, minItemSize: 40 };
</script>

<template>
  <TableV2
    :data="data"
    :components="{ tbody: Body }"
    :columns="columns"
    row-key="id"
    :virtual-list-props="virtualListProps"
    :pagination="false"
    :expandable="{ width: 44 }"
    scrollbar
    aria-label="可变行高工单"
  >
    <template #expandedRow="{ row }">
      <div class="sd:grid sd:gap-1 sd:whitespace-normal">
        <strong>工单 {{ row.id }} 的详情</strong>
        <span>处理人 · {{ row.owner }}</span>
        <span>{{ row.next }}</span>
      </div>
    </template>
  </TableV2>
</template>
