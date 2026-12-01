$env:PYTHONIOENCODING = 'utf-8'
$py = "D:\AI\ComfyUI\ComfyUI_windows_portable\python_embeded\python.exe"
$args = @(
  '--pretrained_model_name_or_path=D:/AI/ComfyUI/ComfyUI_windows_portable/ComfyUI/models/checkpoints/sd_xl_base_1.0.safetensors',
  '--train_data_dir=D:/AI/lora/dataset',
  '--output_dir=D:/AI/lora/output',
  '--output_name=memo_style',
  '--network_module=networks.lora',
  '--network_dim=16',
  '--network_alpha=8',
  '--caption_extension=.txt',
  '--resolution=1024',
  '--train_batch_size=1',
  '--max_train_steps=1000',
  '--learning_rate=1e-4',
  '--optimizer_type=AdamW',
  '--gradient_checkpointing',
  '--mixed_precision=fp16',
  '--no_half_vae',
  '--cache_latents',
  '--save_every_n_steps=250',
  '--max_data_loader_n_workers=0',
  '--seed=7',
  '--min_snr_gamma=5',
  '--sdpa',
  '--logging_dir=D:/AI/lora/logs'
)
$code = "import sys, runpy; sys.path.insert(0, r'D:/AI/sd-scripts'); sys.argv=['sdxl_train_network.py'] + sys.argv[1:]; runpy.run_path(r'D:/AI/sd-scripts/sdxl_train_network.py', run_name='__main__')"
Set-Location "D:\AI\sd-scripts"
& $py -c $code @args
